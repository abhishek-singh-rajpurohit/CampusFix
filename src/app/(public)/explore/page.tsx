import React from "react";
import { ExploreIssuesClient } from "@/components/issues/ExploreIssuesClient";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { getIssuesList, getPublicReferenceData } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const auth = await getCurrentUserWithRole();
  const [issuesData, refData] = await Promise.all([
    getIssuesList({ limit: 9, page: 1, sort: "newest", currentUserId: auth?.userId }),
    getPublicReferenceData(),
  ]);

  return (
    <ExploreIssuesClient
      initialIssues={issuesData.issues}
      initialTotal={issuesData.total}
      categories={refData.categories}
      locations={refData.locations}
    />
  );
}
