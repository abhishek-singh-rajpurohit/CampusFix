"use client";

import React from "react";
import { Activity, HelpCircle } from "lucide-react";
import { motion } from "motion/react";
import { Card } from "@/components/ui/primitives";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import type { CampusHealthScore } from "@/types/campusfix";

export interface HealthTrendPoint {
  period: string;
  score: number;
}

export function CampusHealthScoreCard({
  healthScore,
  trend = [],
}: {
  healthScore: CampusHealthScore;
  trend?: HealthTrendPoint[];
}) {
  const { locale, t } = useTranslation();
  const { lowDataMode } = useAccessibility();
  const isHi = locale === "hi";

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const numericScore =
    healthScore.status === "ready" && healthScore.score !== null
      ? Math.max(0, Math.min(100, healthScore.score))
      : 0;
  const dashOffset = circumference - (numericScore / 100) * circumference;

  const breakdown = [
    {
      label: isHi ? "समाधान दर (40%)" : "Resolution Rate (40%)",
      value: healthScore.resolutionRate,
    },
    {
      label: isHi ? "समय पर समाधान (30%)" : "On-Time Resolution (30%)",
      value: healthScore.onTimeRate,
    },
    {
      label: isHi ? "रिपोर्टकर्ता संतुष्टि (20%)" : "Reporter Satisfaction (20%)",
      value: healthScore.satisfactionRate,
    },
    {
      label: isHi ? "प्रथम-बार सफलता (10%)" : "First-Time Success (10%)",
      value: healthScore.firstTimeResolutionRate,
    },
  ];

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Animated Gauge */}
        <div className="flex items-center gap-5">
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 108 108"
              className="h-28 w-28 -rotate-90"
              role="img"
              aria-label={`Campus Health Score: ${
                healthScore.status === "ready" && healthScore.score !== null
                  ? `${healthScore.score} out of 100`
                  : "Insufficient data"
              }`}
            >
              <circle
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                stroke="var(--border)"
                strokeWidth="10"
              />
              {healthScore.status === "ready" && (
                <motion.circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: lowDataMode ? dashOffset : circumference }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: lowDataMode ? 0 : 0.7, ease: "easeOut" }}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              {healthScore.status === "ready" && healthScore.score !== null ? (
                <>
                  <span className="text-2xl font-extrabold text-[var(--text)]">
                    {healthScore.score}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    / 100
                  </span>
                </>
              ) : (
                <span className="px-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                  --
                </span>
              )}
            </div>
          </div>

          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text)]">
              <Activity className="h-5 w-5 text-[var(--primary-text)]" aria-hidden="true" />
              <span>{t("dashboard.healthScoreTitle")}</span>
            </h2>
            {healthScore.status === "insufficient_data" ? (
              <p className="mt-1 text-sm font-medium text-[var(--warning)]">
                {t("dashboard.insufficientData")} (min. 3 reports required)
              </p>
            ) : (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isHi
                  ? `${healthScore.totalIssues} कुल रिपोर्ट्स व ${healthScore.resolvedCount} समाधान के आधार पर`
                  : `Calculated from ${healthScore.totalIssues} reports and ${healthScore.resolvedCount} verified resolutions.`}
              </p>
            )}
            <p className="mt-2 flex items-start gap-1.5 text-xs text-[var(--text-secondary)]">
              <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
              <span>
                Score = (0.40 × Resolution) + (0.30 × On-Time) + (0.20 × Satisfaction) + (0.10 × First-Time Fix)
              </span>
            </p>
          </div>
        </div>

        {/* Individual Metric Breakdown */}
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:max-w-lg">
          {breakdown.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3"
            >
              <p className="text-xs text-[var(--text-secondary)]">{item.label}</p>
              <p className="mt-1 text-lg font-bold text-[var(--text)]">
                {item.value !== null ? `${item.value}%` : t("dashboard.insufficientData")}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Historical Trend Strip */}
      {trend.length > 0 && (
        <div className="mt-5 border-t border-[var(--border)] pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {isHi ? "ऐतिहासिक स्कोर प्रवृत्ति" : "Historical Score Trend"}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {trend.map((pt) => (
              <div
                key={pt.period}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
              >
                <span className="block text-[11px] text-[var(--text-secondary)]">{pt.period}</span>
                <span className="font-bold text-[var(--primary-text)]">{pt.score} / 100</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
