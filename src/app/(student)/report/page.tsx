import React from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ReportIssueWizard } from "@/components/issues/ReportIssueWizard";
import { getPublicReferenceData } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function ReportIssuePage() {
  const { categories, locations } = await getPublicReferenceData();

  return (
    <DashboardShell>
      <ReportIssueWizard categories={categories} locations={locations} />
    </DashboardShell>
  );
}
