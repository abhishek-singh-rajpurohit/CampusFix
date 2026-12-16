"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LayoutGrid, List, PlusCircle, Search, X } from "lucide-react";
import { IssueCard } from "@/components/issues/IssueCard";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { useCampusRealtime } from "@/hooks/useCampusRealtime";
import { fetchWithRetry } from "@/lib/utils/fetchWithRetry";
import { cn } from "@/lib/utils/cn";
import type { CampusLocation, Category, IssueSummary } from "@/types/campusfix";

export function ExploreIssuesClient({
  initialIssues,
  initialTotal,
  categories,
  locations,
}: {
  initialIssues: IssueSummary[];
  initialTotal: number;
  categories: Category[];
  locations: CampusLocation[];
}) {
  const { locale, t } = useTranslation();
  const { user } = useAuth();
  const { pushToast } = useToast();

  const [issues, setIssues] = useState<IssueSummary[]>(initialIssues);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [sort, setSort] = useState<"newest" | "supported" | "updated">("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);

  const pageSize = 9;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const fetchIssues = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          limit: String(pageSize),
          page: String(targetPage),
          sort,
        });
        if (search.trim()) params.set("q", search.trim());
        if (categoryId) params.set("categoryId", categoryId);
        if (locationId) params.set("locationId", locationId);
        if (status) params.set("status", status);
        if (priority) params.set("priority", priority);

        const res = await fetchWithRetry(`/api/issues?${params.toString()}`);
        const data = (await res.json()) as {
          issues?: IssueSummary[];
          total?: number;
        };
        setIssues(data.issues ?? []);
        setTotal(data.total ?? 0);
      } catch {
        pushToast(t("common.errorGeneric"), "error");
      } finally {
        setLoading(false);
      }
    },
    [search, categoryId, locationId, status, priority, sort, pushToast, t]
  );

  const realtimeStatus = useCampusRealtime({
    tables: ["issues"],
    onChange: () => {
      fetchIssues(page);
    },
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchIssues(page);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchIssues, page]);

  function clearFilters() {
    setSearch("");
    setCategoryId("");
    setLocationId("");
    setStatus("");
    setPriority("");
    setSort("newest");
    setPage(1);
  }

  async function handleVote(issueId: string) {
    if (!user) {
      pushToast("Please sign in to support an issue.", "info");
      return;
    }
    setVotingId(issueId);
    try {
      const res = await fetch(`/api/issues/${issueId}/vote`, { method: "POST" });
      const data = (await res.json()) as {
        voted?: boolean;
        vote_count?: number;
        error?: string;
      };
      if (!res.ok) {
        pushToast(data.error || t("common.errorGeneric"), "error");
        return;
      }
      setIssues((prev) =>
        prev.map((item) =>
          item.id === issueId
            ? {
                ...item,
                has_voted: Boolean(data.voted),
                vote_count: data.vote_count ?? item.vote_count,
              }
            : item
        )
      );
    } finally {
      setVotingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[var(--text)]">{t("explore.title")}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("explore.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RealtimeBadge status={realtimeStatus} />
          <Link href="/report">
            <Button variant="primary">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t("nav.reportIssue")}</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <Card className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t("explore.searchPlaceholder")}
              aria-label={t("explore.searchPlaceholder")}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="View layout"
              className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                aria-label={t("explore.gridView")}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold",
                  viewMode === "grid"
                    ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                    : "text-[var(--text-secondary)]"
                )}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                <span>{t("explore.gridView")}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                aria-label={t("explore.listView")}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold",
                  viewMode === "list"
                    ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                    : "text-[var(--text-secondary)]"
                )}
              >
                <List className="h-4 w-4" aria-hidden="true" />
                <span>{t("explore.listView")}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Select
            aria-label={t("explore.allCategories")}
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("explore.allCategories")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {locale === "hi" ? c.name_hi : c.name_en}
              </option>
            ))}
          </Select>

          <Select
            aria-label={t("explore.allBuildings")}
            value={locationId}
            onChange={(e) => {
              setLocationId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("explore.allBuildings")}</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.building_name}
              </option>
            ))}
          </Select>

          <Select
            aria-label={t("explore.allStatuses")}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("explore.allStatuses")}</option>
            {(
              [
                "submitted",
                "under_review",
                "assigned",
                "in_progress",
                "awaiting_verification",
                "resolved",
                "reopened",
              ] as const
            ).map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </Select>

          <Select
            aria-label={t("explore.allPriorities")}
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("explore.allPriorities")}</option>
            {(["low", "medium", "high", "critical"] as const).map((p) => (
              <option key={p} value={p}>
                {t(`priorities.${p}`)}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort order"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "newest" | "supported" | "updated")
            }
          >
            <option value="newest">{t("explore.sortNewest")}</option>
            <option value="supported">{t("explore.sortSupported")}</option>
            <option value="updated">{t("explore.sortUpdated")}</option>
          </Select>

          <Button variant="outline" onClick={clearFilters}>
            <X className="h-4 w-4" aria-hidden="true" />
            <span>{t("explore.clearFilters")}</span>
          </Button>
        </div>
      </Card>

      {/* Results */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full" />
          ))}
        </div>
      ) : issues.length === 0 ? (
        <EmptyState
          title={t("explore.emptyTitle")}
          description={t("explore.emptyDesc")}
          action={
            <Button variant="outline" onClick={clearFilters}>
              {t("explore.clearFilters")}
            </Button>
          }
        />
      ) : (
        <div
          className={cn(
            "grid gap-5",
            viewMode === "grid" ? "md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
          )}
        >
          {issues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              layout={viewMode}
              onVote={handleVote}
              voting={votingId === issue.id}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[var(--border)] pt-4 text-sm">
          <span className="text-[var(--text-secondary)]">
            {t("common.page")} {page} {t("common.of")} {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {t("common.previous")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              {t("common.next")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
