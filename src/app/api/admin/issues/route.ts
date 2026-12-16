import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidStatusTransition } from "@/features/issues/lifecycle";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { IssueStatus } from "@/types/campusfix";

const adminPatchSchema = z.object({
  issueId: z.string().uuid(),
  status: z
    .enum([
      "submitted",
      "under_review",
      "assigned",
      "in_progress",
      "awaiting_verification",
      "resolved",
      "reopened",
      "rejected",
    ])
    .optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  departmentId: z.string().uuid().optional().nullable(),
  assignedStaffId: z.string().uuid().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  note: z.string().trim().max(1000).optional(),
  duplicateOfId: z.string().uuid().optional().nullable(),
});

export async function PATCH(request: Request) {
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
    const parsed = adminPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data: current } = await supabase
      .from("issues")
      .select("id, status, reporter_id, reference_number")
      .eq("id", input.issueId)
      .maybeSingle();

    if (!current) {
      return NextResponse.json({ error: "Issue not found" }, { status: 404 });
    }

    const prevStatus = current.status as IssueStatus;
    let nextStatus = input.status ?? prevStatus;

    if (input.assignedStaffId && nextStatus === "submitted") {
      nextStatus = "assigned";
    }

    if (input.duplicateOfId) {
      nextStatus = "rejected";
    }

    if (!isValidStatusTransition(prevStatus, nextStatus)) {
      return NextResponse.json(
        { error: `Invalid transition from ${prevStatus} to ${nextStatus}` },
        { status: 400 }
      );
    }

    if (
      nextStatus === "rejected" &&
      !input.duplicateOfId &&
      (!input.note || input.note.trim().length < 5)
    ) {
      return NextResponse.json(
        { error: "A clear rejection reason (at least 5 characters) is required." },
        { status: 400 }
      );
    }

    const updateFields: Record<string, unknown> = {
      status: nextStatus,
    };
    if (input.priority) updateFields.priority = input.priority;
    if (input.departmentId !== undefined) updateFields.department_id = input.departmentId;
    if (input.dueDate !== undefined) updateFields.due_date = input.dueDate || null;
    if (input.duplicateOfId) updateFields.duplicate_of_id = input.duplicateOfId;
    if (nextStatus === "resolved") updateFields.resolved_at = new Date().toISOString();

    const { error: updateErr } = await supabase
      .from("issues")
      .update(updateFields)
      .eq("id", input.issueId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    if (input.assignedStaffId) {
      await supabase.from("issue_assignments").insert({
        issue_id: input.issueId,
        assigned_to: input.assignedStaffId,
        assigned_by: auth.userId,
      });

      await supabase.from("notifications").insert([
        {
          user_id: input.assignedStaffId,
          issue_id: input.issueId,
          message_key: "issue_assigned",
          message_parameters: { reference_number: current.reference_number },
        },
        {
          user_id: current.reporter_id,
          issue_id: input.issueId,
          message_key: "issue_assigned_reporter",
          message_parameters: { reference_number: current.reference_number },
        },
      ]);
    } else if (nextStatus === "under_review" && prevStatus !== "under_review") {
      await supabase.from("notifications").insert({
        user_id: current.reporter_id,
        issue_id: input.issueId,
        message_key: "issue_under_review",
        message_parameters: { reference_number: current.reference_number },
      });
    }

    await supabase.from("issue_history").insert({
      issue_id: input.issueId,
      previous_status: prevStatus,
      new_status: nextStatus,
      changed_by: auth.userId,
      note:
        input.note?.trim() ||
        (input.duplicateOfId
          ? `Merged as duplicate of another report.`
          : `Updated by campus administrator.`),
    });

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
