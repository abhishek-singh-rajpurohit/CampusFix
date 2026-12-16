import React from "react";
import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";
import { getCampusHealthScore, getIssuesList } from "@/lib/supabase/queries";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const [issuesRes, healthScore] = await Promise.all([
    getIssuesList({ limit: 500, sort: "newest" }),
    getCampusHealthScore(),
  ]);

  let avgSatisfaction: number | null = null;
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data: ratings } = await supabase.from("feedback").select("rating");
    if (ratings && ratings.length > 0) {
      const sum = ratings.reduce((acc, r) => acc + Number(r.rating || 0), 0);
      avgSatisfaction = Math.round((sum / ratings.length) * 10) / 10;
    }
  }

  return (
    <AnalyticsClient
      issues={issuesRes.issues}
      avgSatisfaction={avgSatisfaction}
      healthScore={healthScore}
    />
  );
}
