import { NextResponse } from "next/server";
import { geocodeCampusQuery, reverseGeocodeCoords } from "@/lib/maps/geocoding";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Simple in-memory per-IP rate limiter (30 requests/minute)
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
      { error: "Rate limit exceeded. Please use manual building selection or wait a moment." },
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
    return NextResponse.json({ results: [] });
  }

  try {
    const externalResults = await geocodeCampusQuery(query);
    return NextResponse.json({ results: externalResults, fallbackUsed: false });
  } catch {
    // Graceful fallback to institutional campus buildings from database
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("locations")
        .select("building_name, latitude, longitude")
        .ilike("building_name", `%${query.trim()}%`)
        .limit(5);

      if (data && data.length > 0) {
        return NextResponse.json({
          results: data.map((row) => ({
            label: row.building_name,
            latitude: row.latitude,
            longitude: row.longitude,
            provider: "fallback",
          })),
          fallbackUsed: true,
        });
      }
    }

    return NextResponse.json(
      {
        results: [],
        fallbackUsed: true,
        error: "External geocoding service unavailable. Please select a campus building manually.",
      },
      { status: 200 }
    );
  }
}
