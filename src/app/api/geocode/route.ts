import { NextResponse } from "next/server";
import { geocodeCampusQuery, reverseGeocodeCoords } from "@/lib/maps/geocoding";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || entry.resetAt < now) {
    rateMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 30) return false;
  entry.count += 1;
  return true;
}

export async function GET(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Using local campus directory." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  if (lat && lng) {
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    }
    const label = await reverseGeocodeCoords(parsedLat, parsedLng);
    return NextResponse.json({ label });
  }

  if (!query || query.trim().length < 2) {
    return NextResponse.json({ results: [], provider: "directory" });
  }

  // Always check authenticated campus building directory first for instant autocomplete
  const supabase = await createServerSupabaseClient();
  let directoryMatches: Array<{
    label: string;
    latitude: number;
    longitude: number;
    provider: "directory";
  }> = [];

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from("locations")
        .select("building_name, building_code, latitude, longitude")
        .or(
          `building_name.ilike.%${query.trim()}%,building_code.ilike.%${query.trim()}%`
        )
        .limit(5);

      directoryMatches = (data ?? []).map((row) => ({
        label: row.building_code
          ? `${row.building_name} (${row.building_code})`
          : row.building_name,
        latitude: row.latitude,
        longitude: row.longitude,
        provider: "directory" as const,
      }));
    }
  }

  if (directoryMatches.length > 0) {
    return NextResponse.json({
      results: directoryMatches,
      provider: "directory",
      fallbackUsed: false,
    });
  }

  try {
    const external = await geocodeCampusQuery(query);
    return NextResponse.json({
      results: external.results,
      provider: external.provider,
      fallbackUsed: false,
    });
  } catch (err) {
    const msg =
      err instanceof Error && err.message === "NO_EXTERNAL_PROVIDER_CONFIGURED"
        ? "External geocoding key is not configured; using campus building directory."
        : "External geocoding service unavailable; please select a campus building manually.";

    return NextResponse.json(
      {
        results: directoryMatches,
        provider: "directory",
        fallbackUsed: true,
        error: msg,
      },
      { status: 200 }
    );
  }
}
