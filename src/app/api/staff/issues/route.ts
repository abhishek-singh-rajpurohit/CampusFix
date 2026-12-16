import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidStatusTransition } from "@/features/issues/lifecycle";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { IssueStatus } from "@/types/campusfix";

const staffUpdateSchema = z.object({
  issueId: z.string().uuid(),
  status: z.enum(["in_progress", "awaiting_verification"]),
  note: z.string().trim().min(3, "Add a brief progress note").max(1000),
  resolutionPaths: z.array(z.string().min(3)).max(3).default([]),
});

export async function POST(request: Request) {
  const auth = await getCurrentUserWithRole();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (auth.role !== "staff" && auth.role !== "admin") {
    return NextResponse.json({ error: "Maintenance staff access required" }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = staffUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid staff update" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (auth.role === "staff") {
      const { data: assignment } = await supabase
        .from("issue_assignments")
        .select("id")
        .eq("issue_id", input.issueId)
        .eq("assigned_to", auth.userId)
        .maybeSingle();

      if (!assignment) {
        return NextResponse.json(
          { error: "You can only update issues assigned to you." },
          { status: 403 }
        );
      }
    }

    const { data: issue } = await supabase
      .from("issues")
      .select("id, status, reporter_id, reference_number")
      .eq("id", input.issueId)
      .maybeSingle();

    if (!issue) {
      return NextResponse.json({ error: "Issue not found" }, { status: 404 });
    }

    const prevStatus = issue.status as IssueStatus;
    if (!isValidStatusTransition(prevStatus, input.status)) {
      return NextResponse.json(
        { error: `Cannot move issue from ${prevStatus} to ${input.status}` },
        { status: 400 }
      );
    }

    const validPaths = input.resolutionPaths.filter((p) => p.startsWith(`${auth.userId}/`));
    if (validPaths.length > 0) {
      await supabase.from("issue_images").insert(
        validPaths.map((storagePath) => ({
          issue_id: input.issueId,
          storage_path: storagePath,
          image_type: "resolution",
          uploaded_by: auth.userId,
        }))
      );
    }

    await supabase.from("issue_history").insert({
      issue_id: input.issueId,
      previous_status: prevStatus,
      new_status: input.status,
      changed_by: auth.userId,
      note: input.note,
    });

    const { error: updateErr } = await supabase
      .from("issues")
      .update({ status: input.status })
      .eq("id", input.issueId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    if (input.status === "in_progress") {
      await supabase.from("notifications").insert({
        user_id: issue.reporter_id,
        issue_id: input.issueId,
        message_key: "issue_in_progress",
        message_parameters: { reference_number: issue.reference_number },
      });
    } else if (input.status === "awaiting_verification") {
      await supabase.from("notifications").insert({
        user_id: issue.reporter_id,
        issue_id: input.issueId,
        message_key: "awaiting_verification",
        message_parameters: { reference_number: issue.reference_number },
      });
    }

    return NextResponse.json({ ok: true, status: input.status });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
