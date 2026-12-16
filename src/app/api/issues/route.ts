import { NextResponse } from "next/server";
import { z } from "zod";
import { getIssuesList } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const createIssueSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(200),
  description: z
    .string()
    .trim()
    .min(15, "Description must be at least 15 characters")
    .max(4000),
  categoryId: z.string().uuid("Select a valid category"),
  locationId: z.string().uuid("Select a valid building").optional().nullable(),
  floor: z.string().trim().max(50).optional().nullable(),
  roomNumber: z.string().trim().max(50).optional().nullable(),
  landmark: z.string().trim().max(120).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  hideReporterIdentity: z.boolean().default(false),
  storagePaths: z.array(z.string().min(3)).max(3).default([]),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ issues: [], total: 0, configured: false });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Institution membership required to view campus issues." },
      { status: 401 }
    );
  }
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("institution_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!roleRow?.institution_id) {
    return NextResponse.json(
      { error: "Verified institution membership required." },
      { status: 403 }
    );
  }

  const currentUserId = user.id;

  const sortParam = searchParams.get("sort");
  const sort =
    sortParam === "supported" || sortParam === "updated" ? sortParam : "newest";

  const result = await getIssuesList({
    limit: Math.min(50, Math.max(1, Number(searchParams.get("limit") || "12"))),
    page: Math.max(1, Number(searchParams.get("page") || "1")),
    search: searchParams.get("q") || undefined,
    categoryId: searchParams.get("categoryId") || undefined,
    locationId: searchParams.get("locationId") || undefined,
    status: searchParams.get("status") || undefined,
    priority: searchParams.get("priority") || undefined,
    sort,
    currentUserId,
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createIssueSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report data" },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Fetch category department & institution context
    const [{ data: category }, { data: profile }, { data: defaultInst }] =
      await Promise.all([
        supabase
          .from("categories")
          .select("id, department_id")
          .eq("id", input.categoryId)
          .maybeSingle(),
        supabase
          .from("profiles")
          .select("institution_id")
          .eq("id", user.id)
          .maybeSingle(),
        supabase.from("institutions").select("id").limit(1).maybeSingle(),
      ]);

    const institutionId = profile?.institution_id ?? defaultInst?.id;
    if (!institutionId || !category) {
      return NextResponse.json(
        { error: "Institution or category configuration missing." },
        { status: 400 }
      );
    }

    let lat = input.latitude ?? null;
    let lng = input.longitude ?? null;
    if ((lat === null || lng === null) && input.locationId) {
      const { data: locRow } = await supabase
        .from("locations")
        .select("latitude, longitude")
        .eq("id", input.locationId)
        .maybeSingle();
      if (locRow) {
        lat = locRow.latitude;
        lng = locRow.longitude;
      }
    }

    const { data: inserted, error: insertError } = await supabase
      .from("issues")
      .insert({
        reference_number: "",
        reporter_id: user.id,
        institution_id: institutionId,
        title: input.title,
        description: input.description,
        category_id: category.id,
        department_id: category.department_id,
        location_id: input.locationId ?? null,
        floor: input.floor || null,
        room_number: input.roomNumber || null,
        landmark: input.landmark || null,
        latitude: lat,
        longitude: lng,
        priority: input.priority,
        status: "submitted",
        hide_reporter_identity: input.hideReporterIdentity,
      })
      .select("id, reference_number")
      .single();

    if (insertError || !inserted) {
      return NextResponse.json(
        { error: insertError?.message || "Could not create issue" },
        { status: 500 }
      );
    }

    // Record initial status history entry & auto-vote by reporter
    await Promise.all([
      supabase.from("issue_history").insert({
        issue_id: inserted.id,
        previous_status: null,
        new_status: "submitted",
        changed_by: user.id,
        note: "Issue reported by student",
      }),
      supabase
        .from("issue_votes")
        .insert({ issue_id: inserted.id, user_id: user.id })
        .then(() => {}),
    ]);

    // Link uploaded images (server-validated path prefix belonging to uploader)
    const validPaths = input.storagePaths.filter((p) =>
      p.startsWith(`${user.id}/`)
    );
    if (validPaths.length > 0) {
      await supabase.from("issue_images").insert(
        validPaths.map((storagePath) => ({
          issue_id: inserted.id,
          storage_path: storagePath,
          image_type: "report",
          uploaded_by: user.id,
        }))
      );
    }

    // Notify campus administrators via secure RPC (002) or service-role client
    const { error: rpcNotifyErr } = await supabase.rpc("notify_institution_admins", {
      p_issue_id: inserted.id,
      p_reference_number: inserted.reference_number,
      p_title: input.title,
    });

    if (rpcNotifyErr) {
      const adminClient = createAdminSupabaseClient();
      if (adminClient) {
        const { data: adminRoles } = await adminClient
          .from("user_roles")
          .select("user_id")
          .eq("role", "admin");

        if (adminRoles && adminRoles.length > 0) {
          await adminClient.from("notifications").insert(
            adminRoles.map((r) => ({
              user_id: r.user_id,
              issue_id: inserted.id,
              message_key: "new_issue_reported",
              message_parameters: {
                reference_number: inserted.reference_number,
                title: input.title,
              },
            }))
          );
        }
      }
    }

    return NextResponse.json(
      {
        id: inserted.id,
        reference_number: inserted.reference_number,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
