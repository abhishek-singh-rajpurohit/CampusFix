"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, FileText, Home, MapPin, PlusCircle } from "lucide-react";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { cn } from "@/lib/utils/cn";

export function MobileBottomNav() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const pathname = usePathname();

  if (!user) return null;

  const items = [
    { href: "/dashboard", label: t("nav.dashboard"), icon: Home },
    { href: "/explore", label: t("nav.explore"), icon: Compass },
    { href: "/report", label: t("nav.reportIssue"), icon: PlusCircle },
    { href: "/map", label: t("nav.map"), icon: MapPin },
    { href: "/my-reports", label: t("nav.myReports"), icon: FileText },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors",
                  active ? "text-[var(--primary-text)] font-semibold" : "text-[var(--text-secondary)]"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
