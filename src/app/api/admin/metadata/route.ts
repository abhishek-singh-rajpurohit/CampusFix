import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const locationSchema = z.object({
  type: z.literal("location"),
  buildingName: z.string().trim().min(2).max(120),
  buildingCode: z.string().trim().max(20).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const categorySchema = z.object({
  type: z.literal("category"),
  nameEn: z.string().trim().min(2).max(80),
  nameHi: z.string().trim().min(2).max(80),
  departmentId: z.string().uuid().optional().nullable(),
});

export async function POST(request: Request) {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (auth.role !== "admin") {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const { data: inst } = await supabase.from("institutions").select("id").limit(1).maybeSingle();
    if (!inst) {
      return NextResponse.json({ error: "Institution missing" }, { status: 400 });
    }

    if (body.type === "location") {
      const parsed = locationSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("locations")
        .insert({
          institution_id: inst.id,
          building_name: parsed.data.buildingName,
          building_code: parsed.data.buildingCode || null,
          latitude: parsed.data.latitude,
          longitude: parsed.data.longitude,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ location: data }, { status: 201 });
    }

    if (body.type === "category") {
      const parsed = categorySchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("categories")
        .insert({
          name_en: parsed.data.nameEn,
          name_hi: parsed.data.nameHi,
          department_id: parsed.data.departmentId || null,
          icon: "Wrench",
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ category: data }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported metadata type" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
