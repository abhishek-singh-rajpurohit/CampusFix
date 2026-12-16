import React from "react";
import { redirect } from "next/navigation";
import { CampusMapPageClient } from "@/components/maps/CampusMapPageClient";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getIssuesList, getPublicReferenceData } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function CampusMapPage() {
  const configured = isSupabaseConfigured();
  const auth = await getCurrentUserWithRole();

  if (configured && (!auth || !auth.profile?.institution_id)) {
    redirect("/login?next=/map");
  }

  const [issuesRes, refData] = await Promise.all([
    auth
      ? getIssuesList({ limit: 100, sort: "newest", currentUserId: auth.userId })
      : Promise.resolve({ issues: [], total: 0, configured }),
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
