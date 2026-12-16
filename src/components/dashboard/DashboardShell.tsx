"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MapPin,
  PlusCircle,
  Settings,
  Shield,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { cn } from "@/lib/utils/cn";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { role, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
    { href: "/report", label: t("nav.reportIssue"), icon: PlusCircle },
    { href: "/explore", label: t("nav.explore"), icon: Compass },
    { href: "/map", label: t("nav.map"), icon: MapPin },
    { href: "/my-reports", label: t("nav.myReports"), icon: FileText },
    { href: "/notifications", label: t("nav.notifications"), icon: Bell },
    { href: "/settings", label: t("nav.settings"), icon: Settings },
    { href: "/help", label: t("nav.help"), icon: HelpCircle },
  ];

  async function handleLogout() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-1 gap-6 px-4 py-6 sm:px-6">
      {/* Collapsible desktop sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={cn(
          "hidden shrink-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 transition-all duration-150 md:flex",
          collapsed ? "w-[72px]" : "w-60"
        )}
      >
        <div className="space-y-1">
          <div className="mb-2 flex items-center justify-end">
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--primary)] text-[var(--primary-fg)] font-semibold"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}

          {(role === "staff" || role === "admin") && (
            <Link
              href="/staff"
              title={collapsed ? t("nav.staffPanel") : undefined}
              className={cn(
                "flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                pathname.startsWith("/staff")
                  ? "bg-[var(--primary)] text-[var(--primary-fg)] font-semibold"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
              )}
            >
              <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{t("nav.staffPanel")}</span>}
            </Link>
          )}

          {role === "admin" && (
            <Link
              href="/admin"
              title={collapsed ? t("nav.adminPanel") : undefined}
              className={cn(
                "flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                pathname.startsWith("/admin")
                  ? "bg-[var(--primary)] text-[var(--primary-fg)] font-semibold"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
              )}
            >
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="truncate">{t("nav.adminPanel")}</span>}
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? t("nav.logout") : undefined}
          className="mt-4 flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-[var(--error)] hover:bg-[var(--error-bg)]"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>{t("nav.logout")}</span>}
        </button>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
