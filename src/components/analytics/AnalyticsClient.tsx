"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Activity } from "lucide-react";
import { Button, Card, EmptyState, Input, Skeleton } from "@/components/ui/primitives";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import type { CampusHealthScore, IssueSummary } from "@/types/campusfix";
import type { NamedCountPoint, TimeSeriesPoint } from "./AnalyticsCharts";

const DynamicCharts = dynamic(() => import("./AnalyticsCharts"), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full rounded-2xl" />,
});

export function AnalyticsClient({
  issues,
  avgSatisfaction,
  healthScore,
}: {
  issues: IssueSummary[];
  avgSatisfaction: number | null;
  healthScore: CampusHealthScore;
}) {
  const { locale, t } = useTranslation();
  const { lowDataMode } = useAccessibility();

  const [range, setRange] = useState<"7" | "30" | "90" | "custom">("30");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const [renderTimestamp] = useState<number>(() => Date.now());

  const filtered = useMemo(() => {
    const now = renderTimestamp;
    return issues.filter((issue) => {
      const ts = new Date(issue.created_at).getTime();
      if (range === "7") return ts >= now - 7 * 86400000;
      if (range === "30") return ts >= now - 30 * 86400000;
      if (range === "90") return ts >= now - 90 * 86400000;
      if (range === "custom") {
        if (customStart && ts < new Date(customStart).getTime()) return false;
        if (customEnd && ts > new Date(customEnd).getTime() + 86400000) return false;
      }
      return true;
    });
  }, [issues, range, customStart, customEnd, renderTimestamp]);

  const metrics = useMemo(() => {
    const total = filtered.length;
    const resolved = filtered.filter((i) => i.status === "resolved").length;
    const reopened = filtered.filter((i) => i.status === "reopened").length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : null;
    const reopenedRate = total > 0 ? Math.round((reopened / total) * 100) : null;

    const dateBuckets = new Map<string, TimeSeriesPoint>();
    const catMap = new Map<string, number>();
    const bldgMap = new Map<string, number>();
    const deptDurations = new Map<string, number[]>();

    for (const issue of filtered) {
      const day = issue.created_at.slice(0, 10);
      const curr = dateBuckets.get(day) ?? { date: day, reported: 0, resolved: 0 };
      curr.reported += 1;
      if (issue.status === "resolved") curr.resolved += 1;
      dateBuckets.set(day, curr);

      const catLabel = locale === "hi" ? issue.category_name_hi : issue.category_name_en;
      catMap.set(catLabel, (catMap.get(catLabel) ?? 0) + 1);
      bldgMap.set(issue.building_name, (bldgMap.get(issue.building_name) ?? 0) + 1);

      if (issue.department_name && issue.resolved_at) {
        const hrs =
          (new Date(issue.resolved_at).getTime() - new Date(issue.created_at).getTime()) /
          3600000;
        if (hrs >= 0) {
          const arr = deptDurations.get(issue.department_name) ?? [];
          arr.push(hrs);
          deptDurations.set(issue.department_name, arr);
        }
      }
    }

    const timeline = Array.from(dateBuckets.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const byCategory: NamedCountPoint[] = Array.from(catMap.entries()).map(
      ([name, count]) => ({ name, count })
    );
    const byBuilding: NamedCountPoint[] = Array.from(bldgMap.entries()).map(
      ([name, count]) => ({ name, count })
    );
    const byDepartment: NamedCountPoint[] = Array.from(deptDurations.entries()).map(
      ([name, arr]) => ({
        name,
        count: arr.length,
        avgHours: Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10,
      })
    );

    return {
      total,
      resolved,
      resolutionRate,
      reopenedRate,
      timeline,
      byCategory,
      byBuilding,
      byDepartment,
    };
  }, [filtered, locale]);

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[var(--text)]">{t("analytics.title")}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("analytics.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "7", label: t("analytics.last7") },
              { id: "30", label: t("analytics.last30") },
              { id: "90", label: t("analytics.last90") },
              { id: "custom", label: t("analytics.custom") },
            ] as const
          ).map((btn) => (
            <Button
              key={btn.id}
              size="sm"
              variant={range === btn.id ? "primary" : "outline"}
              onClick={() => setRange(btn.id)}
            >
              {btn.label}
            </Button>
          ))}
        </div>
      </div>

      {range === "custom" && (
        <Card className="flex flex-wrap items-center gap-3 p-4">
          <Input
            type="date"
            aria-label="Start date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="w-44"
          />
          <Input
            type="date"
            aria-label="End date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="w-44"
          />
        </Card>
      )}

      {/* Summary KPIs + Campus Health Score */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            {t("analytics.resolutionRate")}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--text)]">
            {metrics.resolutionRate !== null
              ? `${metrics.resolutionRate}%`
              : t("dashboard.insufficientData")}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            {t("analytics.reopenedRate")}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--text)]">
            {metrics.reopenedRate !== null
              ? `${metrics.reopenedRate}%`
              : t("dashboard.insufficientData")}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            {t("analytics.satisfaction")}
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--text)]">
            {avgSatisfaction !== null
              ? `${avgSatisfaction} / 5`
              : t("dashboard.insufficientData")}
          </p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {t("dashboard.healthScoreTitle")}
            </p>
            <Activity className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-[var(--primary)]">
            {healthScore.status === "ready" && healthScore.score !== null
              ? `${healthScore.score} / 100`
              : t("dashboard.insufficientData")}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            40% Resolution · 30% On-Time · 20% Satisfaction · 10% First-Time
          </p>
        </Card>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t("dashboard.insufficientData")}
          description="No database records match the selected time window."
        />
      ) : (
        <>
          {!lowDataMode && (
            <DynamicCharts
              timeline={metrics.timeline}
              byCategory={metrics.byCategory}
              byBuilding={metrics.byBuilding}
              byDepartment={metrics.byDepartment}
            />
          )}

          {/* Accessible Data Table Equivalent */}
          <Card className="overflow-x-auto p-5">
            <h2 className="mb-3 text-base font-bold text-[var(--text)]">
              {t("analytics.tableSummary")}
            </h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Total Reports</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {metrics.byCategory.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2 pr-4 font-medium text-[var(--text)]">{row.name}</td>
                    <td className="py-2 pr-4 text-[var(--text-secondary)]">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}
