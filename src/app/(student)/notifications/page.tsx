"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import { Button, Card, EmptyState, Skeleton } from "@/components/ui/primitives";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { useCampusRealtime } from "@/hooks/useCampusRealtime";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import type { NotificationItem } from "@/types/campusfix";

export default function NotificationsPage() {
  const { locale, t } = useTranslation();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(() => {
    fetch("/api/notifications")
      .then((res) => res.json())
      .then((data: { notifications?: NotificationItem[] }) => {
        setItems(data.notifications ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const realtimeStatus = useCampusRealtime({
    tables: ["notifications"],
    onChange: loadNotifications,
  });

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  function renderText(n: NotificationItem) {
    const ref = String(n.message_parameters?.reference_number || "");
    const title = String(n.message_parameters?.title || "");
    if (n.message_key === "new_issue_reported") {
      return `New issue ${ref}: ${title}`;
    }
    if (n.message_key === "awaiting_verification") {
      return `${ref}: Your reported issue has been addressed. Please verify the resolution.`;
    }
    if (n.message_key === "issue_assigned") {
      return `Issue ${ref} was assigned to you for maintenance.`;
    }
    if (n.message_key === "issue_assigned_reporter") {
      return `Issue ${ref} has been assigned to a maintenance team.`;
    }
    if (n.message_key === "issue_under_review") {
      return `Issue ${ref} is now under review by campus administration.`;
    }
    if (n.message_key === "issue_in_progress") {
      return `Maintenance work is now in progress on issue ${ref}.`;
    }
    if (n.message_key === "issue_reopened") {
      return `Issue ${ref} was reopened by the reporter and requires follow-up.`;
    }
    return `${n.message_key} ${ref}`.trim();
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
              {t("nav.notifications")}
            </h1>
            <RealtimeBadge status={realtimeStatus} />
          </div>
          {items.some((i) => !i.is_read) && (
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Mark all read</span>
            </Button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={t("nav.notifications")}
            description="You are all caught up. Updates on your campus reports will appear here."
          />
        ) : (
          <div className="space-y-3">
            {items.map((n) => (
              <Card
                key={n.id}
                className={cn(
                  "flex items-center justify-between gap-4 p-4",
                  !n.is_read && "border-[var(--primary)]/50 bg-[var(--surface-muted)]"
                )}
              >
                <div>
                  <p className="text-sm font-medium text-[var(--text)]">{renderText(n)}</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {formatDateTime(n.created_at, locale)}
                  </p>
                </div>
                {n.message_parameters?.reference_number && (
                  <Link
                    href={`/issues/${String(n.message_parameters.reference_number)}`}
                    className="text-xs font-semibold text-[var(--primary)] hover:underline"
                  >
                    View →
                  </Link>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
