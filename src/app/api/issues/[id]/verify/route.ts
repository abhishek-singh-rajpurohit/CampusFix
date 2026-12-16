import { NextResponse } from "next/server";
import { z } from "zod";
import { isValidStatusTransition } from "@/features/issues/lifecycle";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { IssueStatus } from "@/types/campusfix";

const verifySchema = z.object({
  action: z.enum(["resolve", "reopen"]),
  reason: z.string().trim().max(1000).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  feedbackComment: z.string().trim().max(500).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: issueId } = await context.params;
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid verification payload" },
        { status: 400 }
      );
    }

    const { data: issue } = await supabase
      .from("issues")
      .select("id, reporter_id, status, reference_number")
      .eq("id", issueId)
      .maybeSingle();

    if (!issue) {
      return NextResponse.json({ error: "Issue not found" }, { status: 404 });
    }

    if (issue.reporter_id !== user.id) {
      return NextResponse.json(
        { error: "Only the original reporter can verify or reopen this issue" },
        { status: 403 }
      );
    }

    const currentStatus = issue.status as IssueStatus;
    const nextStatus: IssueStatus =
      parsed.data.action === "resolve" ? "resolved" : "reopened";

    if (!isValidStatusTransition(currentStatus, nextStatus)) {
      return NextResponse.json(
        { error: `Cannot transition from ${currentStatus} to ${nextStatus}` },
        { status: 400 }
      );
    }

    if (nextStatus === "reopened" && (!parsed.data.reason || parsed.data.reason.length < 5)) {
      return NextResponse.json(
        { error: "Please provide a brief reason explaining why the problem persists." },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {
      status: nextStatus,
    };
    if (nextStatus === "resolved") {
      updatePayload.resolved_at = new Date().toISOString();
    } else {
      updatePayload.resolved_at = null;
    }

    const { error: updateErr } = await supabase
      .from("issues")
      .update(updatePayload)
      .eq("id", issueId);

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    await supabase.from("issue_history").insert({
      issue_id: issueId,
      previous_status: currentStatus,
      new_status: nextStatus,
      changed_by: user.id,
      note:
        nextStatus === "resolved"
          ? "Resolution verified by original reporter."
          : `Reopened by reporter: ${parsed.data.reason}`,
    });

    if (nextStatus === "resolved" && parsed.data.rating) {
      await supabase.from("feedback").upsert(
        {
          issue_id: issueId,
          user_id: user.id,
          rating: parsed.data.rating,
          comment: parsed.data.feedbackComment || null,
        },
        { onConflict: "issue_id,user_id" }
      );
    }

    if (nextStatus === "reopened") {
      // Notify assigned maintenance staff and administrators
      const [{ data: assignments }, { data: admins }] = await Promise.all([
        supabase.from("issue_assignments").select("assigned_to").eq("issue_id", issueId),
        supabase.from("user_roles").select("user_id").eq("role", "admin"),
      ]);
      const targets = new Set<string>();
      for (const a of assignments ?? []) targets.add(a.assigned_to);
      for (const ad of admins ?? []) targets.add(ad.user_id);

      if (targets.size > 0) {
        await supabase.from("notifications").insert(
          Array.from(targets).map((uid) => ({
            user_id: uid,
            issue_id: issueId,
            message_key: "issue_reopened",
            message_parameters: { reference_number: issue.reference_number },
          }))
        );
      }
    }

    return NextResponse.json({ status: nextStatus });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
