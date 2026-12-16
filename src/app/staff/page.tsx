import React from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StaffDashboardClient } from "@/components/staff/StaffDashboardClient";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getIssuesList } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const configured = isSupabaseConfigured();
  const auth = await getCurrentUserWithRole();

  if (configured && !auth) {
    redirect("/login?next=/staff");
  }
  if (configured && auth && auth.role !== "staff" && auth.role !== "admin") {
    redirect("/dashboard");
  }

  const allIssues = await getIssuesList({ limit: 200, sort: "updated", currentUserId: auth?.userId });
  let assignedIssues = allIssues.issues;

  if (auth && auth.role === "staff") {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data: assignments } = await supabase
        .from("issue_assignments")
        .select("issue_id")
        .eq("assigned_to", auth.userId);
      const assignedIds = new Set((assignments ?? []).map((a) => a.issue_id));
      assignedIssues = allIssues.issues.filter((i) => assignedIds.has(i.id));
    }
  }

  return (
    <DashboardShell>
      <StaffDashboardClient assignedIssues={assignedIssues} />
    </DashboardShell>
  );
}
