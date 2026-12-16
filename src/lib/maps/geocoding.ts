export interface GeocodeResult {
  label: string;
  latitude: number;
  longitude: number;
  provider: "nominatim" | "locationiq" | "maptiler" | "fallback";
}

export async function geocodeCampusQuery(query: string): Promise<GeocodeResult[]> {
  const provider = process.env.GEOCODING_API_PROVIDER || "nominatim";
  const apiKey = process.env.GEOCODING_API_KEY || "";
  const userAgent =
    process.env.GEOCODING_USER_AGENT || "CampusFix/1.0 (campusfix@example.edu)";

  const q = query.trim();
  if (q.length < 2) return [];

  if (provider === "locationiq" && apiKey) {
    const url = `https://us1.locationiq.com/v1/search?key=${encodeURIComponent(
      apiKey
    )}&q=${encodeURIComponent(q)}&format=json&limit=5`;
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) throw new Error(`LocationIQ HTTP ${res.status}`);
    const data = (await res.json()) as Array<{
      display_name: string;
      lat: string;
      lon: string;
    }>;
    return data.map((item) => ({
      label: item.display_name,
      latitude: Number(item.lat),
      longitude: Number(item.lon),
      provider: "locationiq",
    }));
  }

  if (provider === "maptiler" && apiKey) {
    const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(
      q
    )}.json?key=${encodeURIComponent(apiKey)}&limit=5`;
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) throw new Error(`MapTiler HTTP ${res.status}`);
    const data = (await res.json()) as {
      features?: Array<{ place_name: string; center: [number, number] }>;
    };
    return (data.features ?? []).map((f) => ({
      label: f.place_name,
      latitude: f.center[1],
      longitude: f.center[0],
      provider: "maptiler",
    }));
  }

  // Default: OpenStreetMap Nominatim
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    q
  )}&format=jsonv2&limit=5`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": userAgent,
      Accept: "application/json",
    },
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    throw new Error(`Nominatim HTTP ${res.status}`);
  }

  const data = (await res.json()) as Array<{
    display_name: string;
    lat: string;
    lon: string;
  }>;

  return data.map((item) => ({
    label: item.display_name,
    latitude: Number(item.lat),
    longitude: Number(item.lon),
    provider: "nominatim",
  }));
}

export async function reverseGeocodeCoords(
  lat: number,
  lng: number
): Promise<string | null> {
  const userAgent =
    process.env.GEOCODING_USER_AGENT || "CampusFix/1.0 (campusfix@example.edu)";
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": userAgent,
        Accept: "application/json",
      },
      next: { revalidate: 600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name ?? null;
  } catch {
    return null;
  }
}
