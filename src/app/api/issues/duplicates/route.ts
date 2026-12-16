import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const duplicateSchema = z.object({
  title: z.string().trim().min(3),
  categoryId: z.string().uuid().optional().nullable(),
  locationId: z.string().uuid().optional().nullable(),
});

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ matches: [] });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = duplicateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ matches: [] });
    }

    const { title, categoryId, locationId } = parsed.data;
    const { data, error } = await supabase.rpc("find_similar_issues", {
      p_title: title,
      p_category_id: categoryId ?? null,
      p_location_id: locationId ?? null,
    });

    if (!error && Array.isArray(data)) {
      return NextResponse.json({ matches: data });
    }

    // Fallback keyword similarity if RPC is unavailable
    const words = title
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4)
      .slice(0, 3);
    let query = supabase
      .from("issues")
      .select("id, reference_number, title, status, locations(building_name)")
      .not("status", "in", "(resolved,rejected)")
      .limit(5);

    if (locationId) query = query.eq("location_id", locationId);
    if (words.length > 0) query = query.ilike("title", `%${words[0]}%`);

    const { data: fallbackRows } = await query;
    const matches = (fallbackRows ?? []).map((r) => ({
      id: r.id,
      reference_number: r.reference_number,
      title: r.title,
      status: r.status,
      building_name:
        (r.locations as unknown as { building_name?: string } | null)?.building_name ??
        "Campus",
      vote_count: 1,
      similarity_score: 0.5,
      match_reason: locationId ? "Same building · Matching keywords" : "Matching keywords",
    }));

    return NextResponse.json({ matches });
  } catch {
    return NextResponse.json({ matches: [] });
  }
}
