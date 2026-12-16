import React from "react";
import { CampusMapPageClient } from "@/components/maps/CampusMapPageClient";
import { getIssuesList, getPublicReferenceData } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function CampusMapPage() {
  const [issuesRes, refData] = await Promise.all([
    getIssuesList({ limit: 100, sort: "newest" }),
    getPublicReferenceData(),
  ]);

  return (
    <CampusMapPageClient
      issues={issuesRes.issues}
      locations={refData.locations}
      categories={refData.categories}
    />
  );
}
