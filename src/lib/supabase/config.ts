export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-id") &&
      !anonKey.includes("your-supabase-anon-key")
  );
}

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  return { url, anonKey };
}

export function getCampusDefaults() {
  return {
    name: process.env.NEXT_PUBLIC_CAMPUS_NAME || "Navodaya Institute of Technology",
    lat: Number(process.env.NEXT_PUBLIC_CAMPUS_LAT || "23.2156"),
    lng: Number(process.env.NEXT_PUBLIC_CAMPUS_LNG || "77.4085"),
    tileUrl:
      process.env.NEXT_PUBLIC_MAP_TILE_URL ||
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  };
}
