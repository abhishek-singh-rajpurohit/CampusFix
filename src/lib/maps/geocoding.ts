export type GeocodingProviderName =
  | "maptiler"
  | "locationiq"
  | "nominatim"
  | "directory";

export interface GeocodeResult {
  label: string;
  latitude: number;
  longitude: number;
  provider: GeocodingProviderName;
}

export interface GeocodingProvider {
  readonly name: GeocodingProviderName;
  search(query: string): Promise<GeocodeResult[]>;
  reverse?(lat: number, lng: number): Promise<string | null>;
}

class MapTilerGeocodingProvider implements GeocodingProvider {
  readonly name = "maptiler" as const;
  constructor(private readonly apiKey: string) {}

  async search(query: string): Promise<GeocodeResult[]> {
    const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(
      query
    )}.json?key=${encodeURIComponent(this.apiKey)}&limit=5`;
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

  async reverse(lat: number, lng: number): Promise<string | null> {
    const url = `https://api.maptiler.com/geocoding/${lng},${lat}.json?key=${encodeURIComponent(
      this.apiKey
    )}&limit=1`;
    const res = await fetch(url, { next: { revalidate: 600 } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      features?: Array<{ place_name: string }>;
    };
    return data.features?.[0]?.place_name ?? null;
  }
}

class LocationIQGeocodingProvider implements GeocodingProvider {
  readonly name = "locationiq" as const;
  constructor(private readonly apiKey: string) {}

  async search(query: string): Promise<GeocodeResult[]> {
    const url = `https://us1.locationiq.com/v1/search?key=${encodeURIComponent(
      this.apiKey
    )}&q=${encodeURIComponent(query)}&format=json&limit=5`;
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

  async reverse(lat: number, lng: number): Promise<string | null> {
    const url = `https://us1.locationiq.com/v1/reverse?key=${encodeURIComponent(
      this.apiKey
    )}&lat=${lat}&lon=${lng}&format=json`;
    const res = await fetch(url, { next: { revalidate: 600 } });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name ?? null;
  }
}

class NominatimGeocodingProvider implements GeocodingProvider {
  readonly name = "nominatim" as const;
  constructor(private readonly userAgent: string) {}

  async search(query: string): Promise<GeocodeResult[]> {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      query
    )}&format=jsonv2&limit=5`;
    const res = await fetch(url, {
      headers: { "User-Agent": this.userAgent, Accept: "application/json" },
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);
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

  async reverse(lat: number, lng: number): Promise<string | null> {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2`;
    const res = await fetch(url, {
      headers: { "User-Agent": this.userAgent, Accept: "application/json" },
      next: { revalidate: 600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name ?? null;
  }
}

export function getConfiguredGeocodingProvider(): GeocodingProvider | null {
  const providerName = (process.env.GEOCODING_API_PROVIDER || "").toLowerCase();
  const apiKey = process.env.GEOCODING_API_KEY || "";
  const validKey =
    Boolean(apiKey) && !apiKey.includes("your-geocoding-api-key");

  if (providerName === "maptiler" && validKey) {
    return new MapTilerGeocodingProvider(apiKey);
  }
  if (providerName === "locationiq" && validKey) {
    return new LocationIQGeocodingProvider(apiKey);
  }
  if (providerName === "nominatim") {
    return new NominatimGeocodingProvider(
      process.env.GEOCODING_USER_AGENT || "CampusFix/1.0"
    );
  }
  return null;
}

export async function geocodeCampusQuery(query: string): Promise<{
  results: GeocodeResult[];
  provider: GeocodingProviderName;
}> {
  const q = query.trim();
  if (q.length < 2) return { results: [], provider: "directory" };

  const provider = getConfiguredGeocodingProvider();
  if (!provider) {
    throw new Error("NO_EXTERNAL_PROVIDER_CONFIGURED");
  }
  const results = await provider.search(q);
  return { results, provider: provider.name };
}

export async function reverseGeocodeCoords(
  lat: number,
  lng: number
): Promise<string | null> {
  const provider = getConfiguredGeocodingProvider();
  if (!provider?.reverse) return null;
  try {
    return await provider.reverse(lat, lng);
  } catch {
    return null;
  }
}
