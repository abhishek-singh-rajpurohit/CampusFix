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
  let initialMembers: Array<{
    user_id: string;
    full_name: string;
    role: string;
    membership_status: string;
  }> = [];

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data: allRoles } = await supabase
      .from("user_roles")
      .select("*")
      .order("created_at", { ascending: false });

    const allIds = (allRoles ?? []).map((r) => r.user_id);
    const { data: profiles } =
      allIds.length > 0
        ? await supabase.from("profiles").select("id, full_name").in("id", allIds)
        : { data: [] };

    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));
    initialMembers = (allRoles ?? []).map((r) => ({
      user_id: r.user_id,
      full_name: nameMap.get(r.user_id) || "Campus User",
      role: r.role,
      membership_status:
        (r as { membership_status?: string }).membership_status ?? "verified",
    }));

    staffMembers = (allRoles ?? [])
      .filter((r) => r.role === "staff" || r.role === "admin")
      .map((r) => ({
        id: r.user_id,
        full_name: nameMap.get(r.user_id) || "Maintenance Staff",
      }));
  }

  return (
    <DashboardShell>
      <AdminDashboardClient
        issues={issuesRes.issues}
        departments={refData.departments}
        staffMembers={staffMembers}
        locations={refData.locations}
        categories={refData.categories}
        initialMembers={initialMembers}
      />
    </DashboardShell>
  );
}
