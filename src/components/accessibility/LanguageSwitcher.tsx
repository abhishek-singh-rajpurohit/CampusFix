"use client";

import React from "react";
import { Languages } from "lucide-react";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { cn } from "@/lib/utils/cn";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useTranslation();

  return (
    <div
      role="group"
      aria-label={t("accessibility.languageLabel")}
      className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-0.5"
    >
      {!compact && (
        <Languages
          className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[var(--text-secondary)] sm:inline"
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        aria-label={t("accessibility.switchToEnglish")}
        className={cn(
          "min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors",
          locale === "en"
            ? "bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs"
            : "text-[var(--text-secondary)] hover:text-[var(--text)]"
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("hi")}
        aria-pressed={locale === "hi"}
        aria-label={t("accessibility.switchToHindi")}
        className={cn(
          "min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors",
          locale === "hi"
            ? "bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs"
            : "text-[var(--text-secondary)] hover:text-[var(--text)]"
        )}
      >
        हिंदी
      </button>
    </div>
  );
}
