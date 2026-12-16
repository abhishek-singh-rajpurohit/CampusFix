"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  Languages,
  Lock,
  Navigation,
  Type,
  Users,
  Wifi,
} from "lucide-react";
import { IssueCard } from "@/components/issues/IssueCard";
import { HeroInteractivePreview } from "@/components/landing/HeroInteractivePreview";
import {
  SpotReportIllustration,
  TrackCollaborateIllustration,
  VerifyResolveIllustration,
} from "@/components/landing/WorkflowIllustrations";
import { Button, Card } from "@/components/ui/primitives";
import { useTranslation } from "@/features/i18n/I18nProvider";
import type { LandingMetrics } from "@/lib/supabase/queries";
import type { IssueSummary } from "@/types/campusfix";

export function LandingPageClient({
  metrics,
  recentIssues,
  isAuthenticatedMember,
}: {
  metrics: LandingMetrics;
  recentIssues: IssueSummary[];
  isAuthenticatedMember: boolean;
}) {
  const { locale, t } = useTranslation();
  const isHi = locale === "hi";

  const statItems = [
    {
      label: t("landing.statReported"),
      value: metrics.configured ? String(metrics.reportedCount) : "0",
      sub: metrics.configured ? undefined : t("landing.noDataYet"),
      icon: FileCheck2,
    },
    {
      label: t("landing.statResolved"),
      value: metrics.configured ? String(metrics.resolvedCount) : "0",
      sub: metrics.configured ? undefined : t("landing.noDataYet"),
      icon: CheckCircle2,
    },
    {
      label: t("landing.statAvgTime"),
      value:
        metrics.configured && metrics.avgResolutionHours !== null
          ? `${metrics.avgResolutionHours} ${t("landing.hoursShort")}`
          : "—",
      sub:
        metrics.configured && metrics.avgResolutionHours !== null
          ? undefined
          : t("landing.noDataYet"),
      icon: Clock,
    },
    {
      label: t("landing.statContributors"),
      value: metrics.configured ? String(metrics.contributorCount) : "0",
      sub: metrics.configured ? undefined : t("landing.noDataYet"),
      icon: Users,
    },
  ];

  const steps = [
    {
      num: t("landing.step1Num"),
      title: t("landing.step1Title"),
      desc: t("landing.step1Desc"),
      illustration: <SpotReportIllustration />,
    },
    {
      num: t("landing.step2Num"),
      title: t("landing.step2Title"),
      desc: t("landing.step2Desc"),
      illustration: <TrackCollaborateIllustration />,
    },
    {
      num: t("landing.step3Num"),
      title: t("landing.step3Title"),
      desc: t("landing.step3Desc"),
      illustration: <VerifyResolveIllustration />,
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
      {/* Asymmetrical Editorial Hero Section */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-5">
            <p className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs font-bold tracking-wider text-[var(--primary-text)]">
              {t("landing.eyebrow")}
            </p>
            <h1
              className={`mt-5 text-4xl font-extrabold text-[var(--text)] sm:text-5xl lg:text-[3.35rem] ${
                isHi ? "tracking-normal leading-[1.22]" : "tracking-tight lg:leading-[1.08]"
              }`}
            >
              <span className="block">{t("landing.heroTitleLine1")}</span>
              <span className="block">{t("landing.heroTitleLine2")}</span>
              <span className="block text-[var(--primary-text)]">
                {t("landing.heroTitleHighlight")}
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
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

          <div className="lg:col-span-7">
            <HeroInteractivePreview />
          </div>
        </div>
      </section>

      {/* Live Aggregated Impact Section */}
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
                  <Icon className="h-5 w-5 text-[var(--primary-text)]" aria-hidden="true" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
                  {item.value}
                </p>
                {item.sub && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.sub}</p>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works with Custom SVG Illustrations */}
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
            {steps.map((step) => (
              <Card key={step.num} className="flex flex-col justify-between p-6">
                <div>
                  <div className="mb-4">{step.illustration}</div>
                  <span className="font-mono text-xs font-bold text-[var(--primary-text)]">
                    {step.num}
                  </span>
                  <h3 className="mt-1.5 text-lg font-bold text-[var(--text)]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {step.desc}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Institution-Scoped Campus Issues Preview */}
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
          {isAuthenticatedMember && recentIssues.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recentIssues.map((issue) => (
                <IssueCard key={issue.id} issue={issue} />
              ))}
            </div>
          ) : (
            <Card className="flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--primary-text)]">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text)]">
                    {isHi
                      ? "सत्यापित संस्थान सदस्यों के लिए गोपनीय कैंपस फ़ीड"
                      : "Campus reports are private to verified institution members"}
                  </h3>
                  <p className="mt-1 max-w-xl text-sm text-[var(--text-secondary)]">
                    {isHi
                      ? "छात्रों की गोपनीयता और कैंपस सुरक्षा के लिए वास्तविक रिपोर्ट विवरण, फ़ोटो और भवन स्थान केवल साइन-इन किए गए संस्थान सदस्यों को दिखाई देते हैं।"
                      : "To protect student privacy and institutional security, real issue descriptions, photographs, comments, and building locations are visible only after signing in."}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2.5">
                <Link href="/login">
                  <Button variant="outline">{t("nav.signIn")}</Button>
                </Link>
                <Link href="/register">
                  <Button variant="primary">{t("nav.getStarted")}</Button>
                </Link>
              </div>
            </Card>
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
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--primary-text)]">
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
                className="bg-[#10B981] font-semibold text-[#052E26] hover:bg-emerald-300"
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
