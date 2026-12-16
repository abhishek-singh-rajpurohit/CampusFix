import React from "react";
import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getIssuesList, getPublicReferenceData } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const configured = isSupabaseConfigured();
  const auth = await getCurrentUserWithRole();

  if (configured && !auth) {
    redirect("/login?next=/admin");
  }
  if (configured && auth && auth.role !== "admin") {
    redirect("/dashboard");
  }

  const [issuesRes, refData] = await Promise.all([
    getIssuesList({ limit: 200, sort: "newest", currentUserId: auth?.userId }),
    getPublicReferenceData(),
  ]);

  let staffMembers: Array<{ id: string; full_name: string }> = [];
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data: staffRoles } = await supabase
      .from("user_roles")
      .select("user_id")
      .in("role", ["staff", "admin"]);
    const ids = (staffRoles ?? []).map((r) => r.user_id);
    if (ids.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", ids);
      staffMembers = profiles ?? [];
    }
  }

  return (
    <DashboardShell>
      <AdminDashboardClient
        issues={issuesRes.issues}
        departments={refData.departments}
        staffMembers={staffMembers}
        locations={refData.locations}
        categories={refData.categories}
      />
    </DashboardShell>
  );
}
