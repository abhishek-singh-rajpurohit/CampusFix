import React from "react";
import { redirect } from "next/navigation";
import { ExploreIssuesClient } from "@/components/issues/ExploreIssuesClient";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getIssuesList, getPublicReferenceData } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const configured = isSupabaseConfigured();
  const auth = await getCurrentUserWithRole();

  if (configured && (!auth || !auth.profile?.institution_id)) {
    redirect("/login?next=/explore");
  }

  const [issuesData, refData] = await Promise.all([
    auth
      ? getIssuesList({ limit: 9, page: 1, sort: "newest", currentUserId: auth.userId })
      : Promise.resolve({ issues: [], total: 0, configured }),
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
