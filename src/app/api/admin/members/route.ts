import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const memberPatchSchema = z.object({
  userId: z.string().uuid(),
  membershipStatus: z.enum(["verified", "rejected", "pending"]),
});

export async function GET() {
  const auth = await getCurrentUserWithRole();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (auth.role !== "admin" || auth.membershipStatus !== "verified") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ members: [] });

  const { data: roles, error } = await supabase
    .from("user_roles")
    .select("user_id, role, membership_status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ members: [], note: error.message });
  }

  const ids = (roles ?? []).map((r) => r.user_id);
  const { data: profiles } =
    ids.length > 0
      ? await supabase.from("profiles").select("id, full_name").in("id", ids)
      : { data: [] };

  const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));
  const members = (roles ?? []).map((r) => ({
    user_id: r.user_id,
    full_name: nameMap.get(r.user_id) || "Campus User",
    role: r.role,
    membership_status:
      (r as { membership_status?: string }).membership_status ?? "verified",
    created_at: r.created_at,
  }));

  return NextResponse.json({ members });
}

export async function PATCH(request: Request) {
  const auth = await getCurrentUserWithRole();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (auth.role !== "admin" || auth.membershipStatus !== "verified") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = memberPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { error } = await supabase
    .from("user_roles")
    .update({ membership_status: parsed.data.membershipStatus })
    .eq("user_id", parsed.data.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
