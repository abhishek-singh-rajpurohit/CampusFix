"use client";

import React from "react";
import Link from "next/link";
import { AccessibilityControls } from "@/components/accessibility/AccessibilityControls";
import { LanguageSwitcher } from "@/components/accessibility/LanguageSwitcher";
import { CampusFixLogo } from "@/components/layout/CampusFixLogo";
import { useTranslation } from "@/features/i18n/I18nProvider";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="mt-auto border-t border-[var(--border)] bg-[var(--surface)] pb-20 md:pb-0">
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <CampusFixLogo />
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {t("brand.tagline")} — {t("landing.heroDescription")}
            </p>
            <LanguageSwitcher />
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t("footer.product")}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/explore" className="text-[var(--text)] hover:text-[var(--primary)]">
                  {t("nav.explore")}
                </Link>
              </li>
              <li>
                <Link href="/report" className="text-[var(--text)] hover:text-[var(--primary)]">
                  {t("nav.reportIssue")}
                </Link>
              </li>
              <li>
                <Link href="/map" className="text-[var(--text)] hover:text-[var(--primary)]">
                  {t("nav.map")}
                </Link>
              </li>
              <li>
                <Link href="/analytics" className="text-[var(--text)] hover:text-[var(--primary)]">
                  {t("nav.analytics")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t("footer.resources")}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="text-[var(--text)] hover:text-[var(--primary)]">
                  {t("nav.about")}
                </Link>
              </li>
              <li>
                <Link href="/help" className="text-[var(--text)] hover:text-[var(--primary)]">
                  {t("nav.help")}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[var(--text)] hover:text-[var(--primary)]">
                  {t("nav.contact")}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-[var(--text)] hover:text-[var(--primary)]">
                  {t("nav.privacy")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t("footer.legal")}
            </h2>
            <AccessibilityControls inline />
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {t("footer.rights")}</p>
          <p>WCAG 2.2 AA · English &amp; हिंदी</p>
        </div>
      </div>
    </footer>
  );
}
