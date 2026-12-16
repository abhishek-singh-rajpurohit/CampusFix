"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  FileText,
  PlusCircle,
  ThumbsUp,
} from "lucide-react";
import { CampusHealthScoreCard } from "@/components/analytics/CampusHealthScoreCard";
import { IssueCard } from "@/components/issues/IssueCard";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import { Button, Card, EmptyState } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { useCampusRealtime } from "@/hooks/useCampusRealtime";
import type { CampusHealthScore, IssueSummary } from "@/types/campusfix";

export function StudentDashboardClient({
  userName,
  stats,
  myRecentIssues,
  campusRecentIssues,
  healthScore,
}: {
  userName: string;
  stats: {
    total: number;
    pending: number;
    resolved: number;
    supported: number;
  };
  myRecentIssues: IssueSummary[];
  campusRecentIssues: IssueSummary[];
  healthScore: CampusHealthScore;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { pushToast } = useToast();
  const realtimeStatus = useCampusRealtime({
    tables: ["issues", "notifications"],
    onChange: ({ table }) => {
      if (table === "notifications") {
        pushToast("New campus update received.", "info");
      }
      router.refresh();
    },
  });

  const kpis = [
    { label: t("dashboard.totalReports"), value: stats.total, icon: FileText },
    { label: t("dashboard.pendingReports"), value: stats.pending, icon: Clock },
    { label: t("dashboard.resolvedReports"), value: stats.resolved, icon: CheckCircle2 },
    { label: t("dashboard.issuesSupported"), value: stats.supported, icon: ThumbsUp },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
            {t("dashboard.welcome")}, {userName}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t("dashboard.subtitle")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <RealtimeBadge status={realtimeStatus} />
          <Link href="/report">
            <Button variant="primary" size="lg">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t("dashboard.reportCta")}</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {item.label}
                </span>
                <Icon className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-3xl font-extrabold text-[var(--text)]">
                {item.value}
              </p>
            </Card>
          );
        })}
      </div>

      {/* Campus Health Score (Transparent & Explainable) */}
      <CampusHealthScoreCard healthScore={healthScore} />

      {/* My Reports */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--text)]">{t("nav.myReports")}</h2>
          <Link href="/my-reports" className="text-xs font-semibold text-[var(--primary-text)] hover:underline">
            {t("dashboard.viewAll")}
          </Link>
        </div>

        {myRecentIssues.length === 0 ? (
          <EmptyState
            title={t("nav.myReports")}
            description={t("dashboard.emptyReports")}
            action={
              <Link href="/report">
                <Button variant="primary">{t("dashboard.reportCta")}</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {myRecentIssues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </section>

      {/* Recent Campus Issues */}
      {campusRecentIssues.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text)]">
              {t("dashboard.nearbyIssues")}
            </h2>
            <Link href="/explore" className="text-xs font-semibold text-[var(--primary-text)] hover:underline">
              {t("dashboard.viewAll")}
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {campusRecentIssues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
