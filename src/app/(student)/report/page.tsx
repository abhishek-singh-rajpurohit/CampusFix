import React from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ReportIssueWizard } from "@/components/issues/ReportIssueWizard";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getPublicReferenceData } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function ReportIssuePage() {
  const configured = isSupabaseConfigured();
  const auth = await getCurrentUserWithRole();

  if (configured && !auth) {
    redirect("/login?next=/report");
  }
  if (configured && auth && auth.membershipStatus !== "verified") {
    redirect("/pending-verification");
  }

  const { categories, locations } = await getPublicReferenceData();

  return (
    <DashboardShell>
      <ReportIssueWizard categories={categories} locations={locations} />
    </DashboardShell>
  );
}
