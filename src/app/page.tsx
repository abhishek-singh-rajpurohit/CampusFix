import { LandingPageClient } from "@/components/landing/LandingPageClient";
import { getIssuesList, getLandingMetrics } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [metrics, recent] = await Promise.all([
    getLandingMetrics(),
    getIssuesList({ limit: 3, sort: "newest" }),
  ]);

  return <LandingPageClient metrics={metrics} recentIssues={recent.issues} />;
}
