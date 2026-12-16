import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const duplicateSchema = z.object({
  title: z.string().trim().min(3),
  categoryId: z.string().uuid().optional().nullable(),
  locationId: z.string().uuid().optional().nullable(),
  roomNumber: z.string().trim().max(50).optional().nullable(),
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

    const { title, categoryId, locationId, roomNumber } = parsed.data;
    const { data: rpcMatches, error: rpcErr } = await supabase.rpc(
      "find_similar_issues",
      {
        p_title: title,
        p_category_id: categoryId ?? null,
        p_location_id: locationId ?? null,
      }
    );

    const candidateIds: string[] =
      !rpcErr && Array.isArray(rpcMatches)
        ? rpcMatches.map((m: { id: string }) => m.id)
        : [];

    // Also inspect recent unresolved issues in the same building/room or matching keywords
    let extraQuery = supabase
      .from("issues")
      .select(
        "id, reference_number, title, status, floor, room_number, created_at, locations(building_name), issue_votes(user_id)"
      )
      .not("status", "in", "(resolved,rejected)")
      .order("created_at", { ascending: false })
      .limit(10);

    if (locationId) {
      extraQuery = extraQuery.eq("location_id", locationId);
    }

    const { data: extraRows } = await extraQuery;
    const rowById = new Map<
      string,
      {
        id: string;
        reference_number: string;
        title: string;
        status: string;
        floor: string | null;
        room_number: string | null;
        created_at: string;
        building_name: string;
        vote_count: number;
        has_voted: boolean;
      }
    >();

    for (const r of extraRows ?? []) {
      const votes = (r.issue_votes as Array<{ user_id: string }> | null) ?? [];
      rowById.set(r.id, {
        id: r.id,
        reference_number: r.reference_number,
        title: r.title,
        status: r.status,
        floor: r.floor,
        room_number: r.room_number,
        created_at: r.created_at,
        building_name:
          (r.locations as unknown as { building_name?: string } | null)?.building_name ??
          "Campus",
        vote_count: votes.length,
        has_voted: votes.some((v) => v.user_id === user.id),
      });
    }

    if (candidateIds.length > 0) {
      const missingIds = candidateIds.filter((id) => !rowById.has(id));
      if (missingIds.length > 0) {
        const { data: missingRows } = await supabase
          .from("issues")
          .select(
            "id, reference_number, title, status, floor, room_number, created_at, locations(building_name), issue_votes(user_id)"
          )
          .in("id", missingIds);

        for (const r of missingRows ?? []) {
          const votes = (r.issue_votes as Array<{ user_id: string }> | null) ?? [];
          rowById.set(r.id, {
            id: r.id,
            reference_number: r.reference_number,
            title: r.title,
            status: r.status,
            floor: r.floor,
            room_number: r.room_number,
            created_at: r.created_at,
            building_name:
              (r.locations as unknown as { building_name?: string } | null)
                ?.building_name ?? "Campus",
            vote_count: votes.length,
            has_voted: votes.some((v) => v.user_id === user.id),
          });
        }
      }
    }

    const keywords = title
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    const normRoom = roomNumber?.trim().toLowerCase() || "";

    const matchesMap = new Map<
      string,
      {
        id: string;
        reference_number: string;
        title: string;
        status: string;
        building_name: string;
        floor: string | null;
        room_number: string | null;
        created_at: string;
        vote_count: number;
        has_voted: boolean;
        similarity_score: number;
        match_reason: string;
      }
    >();

    if (!rpcErr && Array.isArray(rpcMatches)) {
      for (const m of rpcMatches as Array<{
        id: string;
        reference_number: string;
        title: string;
        status: string;
        building_name: string;
        vote_count: number;
        similarity_score: number;
        match_reason: string;
      }>) {
        const detail = rowById.get(m.id);
        const sameRoom =
          Boolean(normRoom) &&
          detail?.room_number?.toLowerCase().includes(normRoom);
        const reasonParts = [m.match_reason, sameRoom ? "Same room" : ""].filter(Boolean);
        matchesMap.set(m.id, {
          id: m.id,
          reference_number: m.reference_number,
          title: m.title,
          status: m.status,
          building_name: detail?.building_name ?? m.building_name,
          floor: detail?.floor ?? null,
          room_number: detail?.room_number ?? null,
          created_at: detail?.created_at ?? new Date().toISOString(),
          vote_count: detail?.vote_count ?? Number(m.vote_count ?? 1),
          has_voted: detail?.has_voted ?? false,
          similarity_score: m.similarity_score,
          match_reason: reasonParts.join(" · ") || "Similar campus issue",
        });
      }
    }

    // Add strong building + room/keyword matches even if trigram score is slightly below threshold
    for (const detail of rowById.values()) {
      if (matchesMap.has(detail.id)) continue;
      const titleLower = detail.title.toLowerCase();
      const kwHits = keywords.filter((kw) => titleLower.includes(kw));
      const sameRoom =
        Boolean(normRoom) &&
        Boolean(detail.room_number?.toLowerCase().includes(normRoom));

      if (sameRoom || kwHits.length >= 1) {
        const reasons = [
          locationId ? "Same building" : "",
          sameRoom ? "Same room" : "",
          kwHits.length > 0 ? "Matching keywords" : "",
        ].filter(Boolean);
        matchesMap.set(detail.id, {
          ...detail,
          similarity_score: sameRoom ? 0.75 : 0.45,
          match_reason: reasons.join(" · "),
        });
      }
    }

    const matches = Array.from(matchesMap.values())
      .sort((a, b) => b.similarity_score - a.similarity_score)
      .slice(0, 5);

    return NextResponse.json({ matches });
  } catch {
    return NextResponse.json({ matches: [] });
  }
}
