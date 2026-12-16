import { LandingPageClient } from "@/components/landing/LandingPageClient";
import { getCurrentUserWithRole } from "@/lib/permissions/serverAuth";
import { getIssuesList, getLandingMetrics } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const auth = await getCurrentUserWithRole();
  const isAuthenticatedMember = Boolean(auth?.userId && auth.profile?.institution_id);

  const [metrics, recent] = await Promise.all([
    getLandingMetrics(),
    isAuthenticatedMember
      ? getIssuesList({ limit: 3, sort: "newest", currentUserId: auth?.userId })
      : Promise.resolve({ issues: [], total: 0, configured: false }),
  ]);

  return (
    <LandingPageClient
      metrics={metrics}
      recentIssues={recent.issues}
      isAuthenticatedMember={isAuthenticatedMember}
    />
  );
}
