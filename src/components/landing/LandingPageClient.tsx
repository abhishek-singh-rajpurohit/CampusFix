"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Languages,
  Navigation,
  ShieldCheck,
  Type,
  Users,
  Wifi,
} from "lucide-react";
import { IssueCard } from "@/components/issues/IssueCard";
import { HeroInteractivePreview } from "@/components/landing/HeroInteractivePreview";
import { Button, Card, EmptyState } from "@/components/ui/primitives";
import { useTranslation } from "@/features/i18n/I18nProvider";
import type { LandingMetrics } from "@/lib/supabase/queries";
import type { IssueSummary } from "@/types/campusfix";

export function LandingPageClient({
  metrics,
  recentIssues,
}: {
  metrics: LandingMetrics;
  recentIssues: IssueSummary[];
}) {
  const { t } = useTranslation();

  const statItems = [
    {
      label: t("landing.statReported"),
      value: metrics.configured ? String(metrics.reportedCount) : t("landing.noDataYet"),
      icon: FileCheck2,
    },
    {
      label: t("landing.statResolved"),
      value: metrics.configured ? String(metrics.resolvedCount) : t("landing.noDataYet"),
      icon: CheckCircle2,
    },
    {
      label: t("landing.statAvgTime"),
      value:
        metrics.configured && metrics.avgResolutionHours !== null
          ? `${metrics.avgResolutionHours} ${t("landing.hoursShort")}`
          : t("landing.noDataYet"),
      icon: Clock,
    },
    {
      label: t("landing.statContributors"),
      value: metrics.configured ? String(metrics.contributorCount) : t("landing.noDataYet"),
      icon: Users,
    },
  ];

  const steps = [
    {
      num: t("landing.step1Num"),
      title: t("landing.step1Title"),
      desc: t("landing.step1Desc"),
      icon: Camera,
    },
    {
      num: t("landing.step2Num"),
      title: t("landing.step2Title"),
      desc: t("landing.step2Desc"),
      icon: ClipboardCheck,
    },
    {
      num: t("landing.step3Num"),
      title: t("landing.step3Title"),
      desc: t("landing.step3Desc"),
      icon: ShieldCheck,
    },
  ];

  const a11yCards = [
    {
      title: t("landing.a11yCard1Title"),
      desc: t("landing.a11yCard1Desc"),
      icon: Languages,
    },
    {
      title: t("landing.a11yCard2Title"),
      desc: t("landing.a11yCard2Desc"),
      icon: Type,
    },
    {
      title: t("landing.a11yCard3Title"),
      desc: t("landing.a11yCard3Desc"),
      icon: Navigation,
    },
    {
      title: t("landing.a11yCard4Title"),
      desc: t("landing.a11yCard4Desc"),
      icon: Wifi,
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs font-bold tracking-wider text-[var(--primary)]">
              {t("landing.eyebrow")}
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              <span className="block">{t("landing.heroTitleLine1")}</span>
              <span className="block">{t("landing.heroTitleLine2")}</span>
              <span className="block text-[var(--primary)]">
                {t("landing.heroTitleHighlight")}
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {t("landing.heroDescription")}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/report">
                <Button variant="primary" size="lg">
                  <span>{t("landing.primaryCta")}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link href="/explore">
                <Button variant="outline" size="lg">
                  {t("landing.secondaryCta")}
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroInteractivePreview />
          </div>
        </div>
      </section>

      {/* Live Impact Section */}
      <section className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
            {t("landing.impactTitle")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {t("landing.impactSubtitle")}
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statItems.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {item.label}
                  </span>
                  <Icon className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
                  {item.value}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-[var(--border)] bg-[var(--surface)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
              {t("landing.howTitle")}
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
              {t("landing.howSubtitle")}
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.num} className="flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-[var(--primary)]">
                        {step.num}
                      </span>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--primary)]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-[var(--text)]">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {step.desc}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Campus Issues */}
      <section className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
              {t("landing.recentTitle")}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] sm:text-base">
              {t("landing.recentSubtitle")}
            </p>
          </div>
          <Link href="/explore">
            <Button variant="outline" size="sm">
              <span>{t("landing.viewAllIssues")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        <div className="mt-8">
          {recentIssues.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recentIssues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={t("explore.emptyTitle")}
              description={t("dashboard.emptyReports")}
              action={
                <Link href="/report">
                  <Button variant="primary">{t("landing.primaryCta")}</Button>
                </Link>
              }
            />
          )}
        </div>
      </section>

      {/* Transparency Section */}
      <section className="border-y border-[var(--border)] bg-[var(--surface)] py-14 sm:py-16">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
              {t("landing.transparencyTitle")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {t("landing.transparencySubtitle")}
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Card className="p-6">
              <h3 className="text-base font-bold text-[var(--text)]">
                {t("landing.transparencyPoint1Title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t("landing.transparencyPoint1Desc")}
              </p>
            </Card>
            <Card className="p-6">
              <h3 className="text-base font-bold text-[var(--text)]">
                {t("landing.transparencyPoint2Title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t("landing.transparencyPoint2Desc")}
              </p>
            </Card>
            <Card className="p-6">
              <h3 className="text-base font-bold text-[var(--text)]">
                {t("landing.transparencyPoint3Title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {t("landing.transparencyPoint3Desc")}
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Accessibility Section */}
      <section className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
            {t("landing.a11ySectionTitle")}
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)] sm:text-base">
            {t("landing.a11ySectionSubtitle")}
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {a11yCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.title} className="p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--primary)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[var(--text)]">{card.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {card.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6">
        <div className="rounded-3xl bg-[#052E26] px-6 py-12 text-white sm:px-12 sm:py-14">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t("landing.finalCtaTitle")}
              </h2>
              <p className="mt-2 text-sm text-emerald-100/90 sm:text-base">
                {t("landing.finalCtaDesc")}
              </p>
            </div>
            <Link href="/register">
              <Button
                size="lg"
                className="bg-[#10B981] text-[#052E26] hover:bg-emerald-300 font-semibold"
              >
                <span>{t("landing.finalCtaBtn")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
