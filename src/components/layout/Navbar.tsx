"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Menu, Shield, User, Wrench, X } from "lucide-react";
import { AccessibilityControls } from "@/components/accessibility/AccessibilityControls";
import { LanguageSwitcher } from "@/components/accessibility/LanguageSwitcher";
import { CampusFixLogo } from "@/components/layout/CampusFixLogo";
import { Button } from "@/components/ui/primitives";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { cn } from "@/lib/utils/cn";

export function Navbar() {
  const { t } = useTranslation();
  const { user, profile, role, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t("nav.home") },
    { href: "/#how-it-works", label: t("nav.howItWorks") },
    { href: "/explore", label: t("nav.explore") },
    { href: "/map", label: t("nav.map") },
    { href: "/analytics", label: t("nav.analytics") },
    { href: "/about", label: t("nav.about") },
  ];

  async function handleLogout() {
    await signOut();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "";

  const dashboardHref =
    role === "admin" ? "/admin" : role === "staff" ? "/staff" : "/dashboard";

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-2"
          aria-label="CampusFix Home"
        >
          <CampusFixLogo />
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 xl:flex">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : !item.href.includes("#") && pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap",
                  active
                    ? "bg-[var(--surface-muted)] text-[var(--primary)] font-semibold"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right controls: Prominent Language Switcher + Accessibility + Auth */}
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <div className="hidden sm:block">
            <AccessibilityControls />
          </div>

          {user ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href="/notifications"
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                aria-label={t("nav.notifications")}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={dashboardHref}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-xs font-semibold text-[var(--text)] hover:opacity-90"
              >
                {role === "admin" ? (
                  <Shield className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                ) : role === "staff" ? (
                  <Wrench className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                ) : (
                  <User className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                )}
                <span className="max-w-[110px] truncate">{displayName}</span>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                aria-label={t("nav.logout")}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  {t("nav.signIn")}
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm">
                  {t("nav.getStarted")}
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t("nav.closeMenu") : t("nav.menu")}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] xl:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 xl:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-muted)]"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-3 border-t border-[var(--border)] pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t("accessibility.controlsLabel")}
              </p>
              <AccessibilityControls inline />
            </div>
            <div className="mt-2 flex flex-col gap-2 border-t border-[var(--border)] pt-3">
              {user ? (
                <>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--primary-fg)]"
                  >
                    {t("nav.dashboard")} ({displayName})
                  </Link>
                  <Button variant="outline" onClick={handleLogout}>
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{t("nav.logout")}</span>
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">
                      {t("nav.signIn")}
                    </Button>
                  </Link>
                  <Link href="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" className="w-full">
                      {t("nav.getStarted")}
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
