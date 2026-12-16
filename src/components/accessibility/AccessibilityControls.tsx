"use client";

import React, { useState } from "react";
import { Contrast, Moon, SlidersHorizontal, Sun, Wifi } from "lucide-react";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { cn } from "@/lib/utils/cn";

export function AccessibilityControls({ inline = false }: { inline?: boolean }) {
  const {
    theme,
    setTheme,
    fontScale,
    decreaseFont,
    resetFont,
    increaseFont,
    lowDataMode,
    toggleLowDataMode,
  } = useAccessibility();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const controlsContent = (
    <div
      role="region"
      aria-label={t("accessibility.controlsLabel")}
      className="flex flex-wrap items-center gap-2"
    >
      {/* Font scale A- A A+ */}
      <div
        role="group"
        aria-label={t("accessibility.fontReset")}
        className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-0.5"
      >
        <button
          type="button"
          onClick={decreaseFont}
          aria-label={t("accessibility.fontDecrease")}
          aria-pressed={fontScale === "sm"}
          className={cn(
            "min-h-[32px] min-w-[32px] rounded-lg px-2 text-xs font-bold transition-colors",
            fontScale === "sm"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text)]"
          )}
        >
          A-
        </button>
        <button
          type="button"
          onClick={resetFont}
          aria-label={t("accessibility.fontReset")}
          aria-pressed={fontScale === "base"}
          className={cn(
            "min-h-[32px] min-w-[32px] rounded-lg px-2 text-xs font-bold transition-colors",
            fontScale === "base"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text)]"
          )}
        >
          A
        </button>
        <button
          type="button"
          onClick={increaseFont}
          aria-label={t("accessibility.fontIncrease")}
          aria-pressed={fontScale === "lg"}
          className={cn(
            "min-h-[32px] min-w-[32px] rounded-lg px-2 text-xs font-bold transition-colors",
            fontScale === "lg"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text)]"
          )}
        >
          A+
        </button>
      </div>

      {/* Theme Mode: Light / Dark / High Contrast */}
      <div
        role="group"
        aria-label={t("accessibility.themeLabel")}
        className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-0.5"
      >
        <button
          type="button"
          onClick={() => setTheme("light")}
          aria-pressed={theme === "light"}
          aria-label={t("accessibility.themeLight")}
          title={t("accessibility.themeLight")}
          className={cn(
            "inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg px-2 text-xs font-medium transition-colors",
            theme === "light"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text)]"
          )}
        >
          <Sun className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          aria-pressed={theme === "dark"}
          aria-label={t("accessibility.themeDark")}
          title={t("accessibility.themeDark")}
          className={cn(
            "inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg px-2 text-xs font-medium transition-colors",
            theme === "dark"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text)]"
          )}
        >
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setTheme("high-contrast")}
          aria-pressed={theme === "high-contrast"}
          aria-label={t("accessibility.themeHighContrast")}
          title={t("accessibility.themeHighContrast")}
          className={cn(
            "inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg px-2 text-xs font-medium transition-colors",
            theme === "high-contrast"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text)]"
          )}
        >
          <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Low-Data Mode Toggle */}
      <button
        type="button"
        onClick={toggleLowDataMode}
        aria-pressed={lowDataMode}
        aria-label={t("accessibility.lowDataMode")}
        title={t("accessibility.lowDataDesc")}
        className={cn(
          "inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors",
          lowDataMode
            ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]"
            : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text)]"
        )}
      >
        <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t("accessibility.lowDataShort")}</span>
      </button>
    </div>
  );

  if (inline) {
    return controlsContent;
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={t("accessibility.controlsLabel")}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)]"
      >
        <SlidersHorizontal className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
        <span className="hidden xl:inline">{t("accessibility.controlsLabel")}</span>
      </button>

      {open && (
        <div
          className="absolute right-0 top-12 z-50 w-72 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl"
          role="dialog"
          aria-label={t("accessibility.controlsLabel")}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t("accessibility.controlsLabel")}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded px-2 py-0.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text)]"
            >
              {t("common.close")}
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {controlsContent}
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t("accessibility.lowDataDesc")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
