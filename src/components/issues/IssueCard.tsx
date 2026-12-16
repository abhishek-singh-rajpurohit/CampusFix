"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ImageIcon, MapPin, MessageSquare, ThumbsUp } from "lucide-react";
import { Card, PriorityBadge, StatusBadge } from "@/components/ui/primitives";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { cn } from "@/lib/utils/cn";
import { formatRelativeTime } from "@/lib/utils/format";
import type { IssueSummary } from "@/types/campusfix";

export function IssueCard({
  issue,
  layout = "grid",
  onVote,
  voting = false,
}: {
  issue: IssueSummary;
  layout?: "grid" | "list";
  onVote?: (issueId: string) => void;
  voting?: boolean;
}) {
  const { locale, t } = useTranslation();
  const { lowDataMode } = useAccessibility();
  const [imageRequested, setImageRequested] = useState(false);

  const showImage = Boolean(issue.thumbnail_url) && (!lowDataMode || imageRequested);
  const categoryLabel = locale === "hi" ? issue.category_name_hi : issue.category_name_en;
  const locationText = [issue.building_name, issue.floor, issue.room_number]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card
      className={cn(
        "group flex overflow-hidden transition-colors hover:border-[var(--primary)]/50",
        layout === "list" ? "flex-col sm:flex-row" : "flex-col"
      )}
    >
      {/* Thumbnail or clean category visual */}
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center bg-[var(--surface-muted)]",
          layout === "list" ? "h-40 w-full sm:h-auto sm:w-52" : "h-40 w-full"
        )}
      >
        {showImage && issue.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={issue.thumbnail_url}
            alt={`${issue.title} — ${locationText}`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : issue.thumbnail_url && lowDataMode ? (
          <button
            type="button"
            onClick={() => setImageRequested(true)}
            className="flex flex-col items-center gap-1.5 px-4 py-3 text-xs font-medium text-[var(--primary-text)] hover:underline"
          >
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
            <span>{t("issueDetail.loadImageOnDemand")}</span>
          </button>
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-4 text-center text-[var(--text-secondary)]">
            <MapPin className="h-6 w-6 text-[var(--primary)]" aria-hidden="true" />
            <span className="text-xs font-medium">{categoryLabel}</span>
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-lg bg-[var(--surface)]/95 px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text)] shadow-xs">
          {issue.reference_number}
        </span>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={issue.status} label={t(`statuses.${issue.status}`)} />
            <PriorityBadge
              priority={issue.priority}
              label={t(`priorities.${issue.priority}`)}
            />
          </div>

          <h3 className="mt-2.5 text-base font-bold leading-snug text-[var(--text)]">
            <Link
              href={`/issues/${issue.reference_number}`}
              className="hover:text-[var(--primary)] focus-visible:underline"
            >
              {issue.title}
            </Link>
          </h3>

          <p className="mt-1.5 line-clamp-2 text-sm text-[var(--text-secondary)]">
            {issue.description}
          </p>

          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            <span className="truncate">{locationText}</span>
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-3">
            {onVote ? (
              <button
                type="button"
                onClick={() => onVote(issue.id)}
                disabled={voting}
                aria-pressed={Boolean(issue.has_voted)}
                className={cn(
                  "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 font-semibold transition-colors",
                  issue.has_voted
                    ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]"
                    : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)] hover:border-[var(--primary)]"
                )}
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{issue.vote_count}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-[var(--text)]">
                <ThumbsUp className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                {issue.vote_count} {t("explore.supporters")}
              </span>
            )}

            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              {issue.comment_count}
            </span>

            <span>{formatRelativeTime(issue.created_at, locale)}</span>
          </div>

          <Link
            href={`/issues/${issue.reference_number}`}
            className="inline-flex items-center gap-1 font-semibold text-[var(--primary-text)] hover:underline"
          >
            <span>{categoryLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
