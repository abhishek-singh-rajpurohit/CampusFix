import React from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StudentDashboardClient } from "@/components/dashboard/StudentDashboardClient";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCampusHealthScore, getIssuesList } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const configured = isSupabaseConfigured();
  const auth = await getCurrentUserWithRole();

  if (configured && !auth) {
    redirect("/login?next=/dashboard");
  }
  if (configured && auth && auth.membershipStatus !== "verified") {
    redirect("/pending-verification");
  }

  let supportedCount = 0;
  if (auth) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { count } = await supabase
        .from("issue_votes")
        .select("issue_id", { count: "exact", head: true })
        .eq("user_id", auth.userId);
      supportedCount = count ?? 0;
    }
  }

  const [myIssuesRes, allMyRes, campusRes, healthScore] = await Promise.all([
    auth
      ? getIssuesList({ reporterId: auth.userId, limit: 2, currentUserId: auth.userId })
      : Promise.resolve({ issues: [], total: 0, configured }),
    auth
      ? getIssuesList({ reporterId: auth.userId, limit: 100, currentUserId: auth.userId })
      : Promise.resolve({ issues: [], total: 0, configured }),
    getIssuesList({ limit: 2, sort: "newest", currentUserId: auth?.userId }),
    getCampusHealthScore(),
  ]);

  const resolvedCount = allMyRes.issues.filter((i) => i.status === "resolved").length;
  const pendingCount = allMyRes.issues.filter(
    (i) => i.status !== "resolved" && i.status !== "rejected"
  ).length;

  return (
    <DashboardShell>
      <StudentDashboardClient
        userName={auth?.profile?.full_name || auth?.email?.split("@")[0] || "Student"}
        stats={{
          total: allMyRes.total,
          pending: pendingCount,
          resolved: resolvedCount,
          supported: supportedCount,
        }}
        myRecentIssues={myIssuesRes.issues}
        campusRecentIssues={campusRes.issues}
        healthScore={healthScore}
      />
    </DashboardShell>
  );
}
