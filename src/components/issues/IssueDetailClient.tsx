"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ImageIcon,
  MapPin,
  RefreshCw,
  Share2,
  Star,
  ThumbsUp,
} from "lucide-react";
import { IssueCard } from "@/components/issues/IssueCard";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import {
  Button,
  Card,
  PriorityBadge,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { useCampusRealtime } from "@/hooks/useCampusRealtime";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import type {
  IssueComment,
  IssueHistoryEntry,
  IssueImage,
  IssueSummary,
} from "@/types/campusfix";

export function IssueDetailClient({
  issue,
  images,
  history,
  initialComments,
  related,
}: {
  issue: IssueSummary;
  images: IssueImage[];
  history: IssueHistoryEntry[];
  initialComments: IssueComment[];
  related: IssueSummary[];
}) {
  const { locale, t } = useTranslation();
  const { lowDataMode } = useAccessibility();
  const { user } = useAuth();
  const { pushToast } = useToast();
  const router = useRouter();

  const [voteCount, setVoteCount] = useState(issue.vote_count);
  const [hasVoted, setHasVoted] = useState(Boolean(issue.has_voted));
  const [localComments, setLocalComments] = useState<IssueComment[]>([]);
  const comments = [...initialComments, ...localComments.filter((lc) => !initialComments.some((ic) => ic.id === lc.id))];

  const realtimeStatus = useCampusRealtime({
    tables: ["issues", "issue_history", "comments"],
    onChange: () => {
      setLocalComments([]);
      router.refresh();
    },
  });
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  const [showReopenBox, setShowReopenBox] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const [rating, setRating] = useState(5);
  const [verifying, setVerifying] = useState(false);
  const [loadedLowDataImages, setLoadedLowDataImages] = useState(false);

  const reportImages = images.filter((i) => i.image_type === "report");
  const resolutionImages = images.filter((i) => i.image_type === "resolution");

  const isReporter = Boolean(user && user.id === issue.reporter_id);
  const canVerify = isReporter && issue.status === "awaiting_verification";

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      pushToast(t("issueDetail.linkCopied"), "success");
    } catch {
      pushToast(window.location.href, "info");
    }
  }

  async function handleToggleVote() {
    if (!user) {
      pushToast("Please sign in to support this issue.", "info");
      return;
    }
    const res = await fetch(`/api/issues/${issue.id}/vote`, { method: "POST" });
    const data = (await res.json()) as { voted?: boolean; vote_count?: number };
    if (res.ok) {
      setHasVoted(Boolean(data.voted));
      setVoteCount(data.vote_count ?? voteCount);
    }
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      pushToast("Sign in to post a comment.", "info");
      return;
    }
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const res = await fetch(`/api/issues/${issue.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentText.trim() }),
      });
      const data = (await res.json()) as { comment?: IssueComment; error?: string };
      if (!res.ok || !data.comment) {
        pushToast(data.error || t("common.errorGeneric"), "error");
        return;
      }
      setLocalComments((prev) => [...prev, data.comment as IssueComment]);
      setCommentText("");
    } finally {
      setPostingComment(false);
    }
  }

  async function handleVerify(action: "resolve" | "reopen") {
    setVerifying(true);
    try {
      const res = await fetch(`/api/issues/${issue.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          rating: action === "resolve" ? rating : undefined,
          reason: action === "reopen" ? reopenReason.trim() : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        pushToast(data.error || t("common.errorGeneric"), "error");
        return;
      }
      pushToast(
        action === "resolve" ? "Issue verified and closed." : "Issue reopened.",
        "success"
      );
      router.refresh();
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t("issueDetail.backToExplore")}</span>
        </Link>

        <div className="flex items-center gap-2">
          <RealtimeBadge status={realtimeStatus} />
          <Button variant="outline" size="sm" onClick={handleCopyLink}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{t("issueDetail.shareLink")}</span>
          </Button>
        </div>
      </div>

      {/* Reporter Verification Banner */}
      {canVerify && (
        <Card className="border-emerald-500/50 bg-[var(--success-bg)] p-6">
          <h2 className="text-lg font-bold text-[var(--text)]">
            {t("issueDetail.verifyBannerTitle")}
          </h2>

          <div className="mt-3 flex items-center gap-2 text-sm text-[var(--text)]">
            <span>Satisfaction:</span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className="p-1"
              >
                <Star
                  className={cn(
                    "h-5 w-5",
                    star <= rating
                      ? "fill-amber-400 text-amber-500"
                      : "text-[var(--text-secondary)]"
                  )}
                />
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              variant="primary"
              disabled={verifying}
              onClick={() => handleVerify("resolve")}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t("issueDetail.verifyYes")}</span>
            </Button>
            <Button
              variant="outline"
              disabled={verifying}
              onClick={() => setShowReopenBox((prev) => !prev)}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t("issueDetail.verifyNo")}</span>
            </Button>
          </div>

          {showReopenBox && (
            <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
              <label htmlFor="reopen-reason" className="block text-sm font-medium text-[var(--text)]">
                {t("issueDetail.reopenReasonLabel")}
              </label>
              <Textarea
                id="reopen-reason"
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                rows={3}
              />
              <Button
                variant="danger"
                disabled={verifying || reopenReason.trim().length < 5}
                onClick={() => handleVerify("reopen")}
              >
                {t("issueDetail.reopenSubmit")}
              </Button>
            </div>
          )}
        </Card>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[var(--surface-muted)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--primary-text)]">
                {issue.reference_number}
              </span>
              <StatusBadge status={issue.status} label={t(`statuses.${issue.status}`)} />
              <PriorityBadge
                priority={issue.priority}
                label={t(`priorities.${issue.priority}`)}
              />
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
              {issue.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                {[issue.building_name, issue.floor, issue.room_number, issue.landmark]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <span>
                {t("issueDetail.reportedBy")}:{" "}
                {issue.hide_reporter_identity
                  ? t("issueDetail.anonymousStudent")
                  : issue.reporter_display_name}
              </span>
              <span>{formatDateTime(issue.created_at, locale)}</span>
            </div>

            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[var(--text)] sm:text-base">
              {issue.description}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-5">
              <Button
                variant={hasVoted ? "primary" : "outline"}
                onClick={handleToggleVote}
                aria-pressed={hasVoted}
              >
                <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                <span>
                  {hasVoted ? t("explore.supportedBtn") : t("explore.affectedBtn")} ({voteCount})
                </span>
              </Button>
            </div>
          </Card>

          {/* Evidence & Before/After Comparison */}
          {(reportImages.length > 0 || resolutionImages.length > 0) && (
            <Card className="space-y-4 p-6">
              <h2 className="text-lg font-bold text-[var(--text)]">
                {reportImages.length > 0 && resolutionImages.length > 0
                  ? t("issueDetail.beforeAfterTitle")
                  : t("issueDetail.evidenceTitle")}
              </h2>

              {lowDataMode && !loadedLowDataImages ? (
                <Button variant="outline" onClick={() => setLoadedLowDataImages(true)}>
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                  <span>{t("issueDetail.loadImageOnDemand")}</span>
                </Button>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {reportImages.map((img, i) =>
                    img.signed_url ? (
                      <figure key={img.id} className="space-y-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.signed_url}
                          alt={`${issue.title} reported evidence ${i + 1}`}
                          className="h-56 w-full rounded-xl border border-[var(--border)] object-cover"
                        />
                        <figcaption className="text-xs font-medium text-[var(--text-secondary)]">
                          {t("issueDetail.evidenceTitle")} #{i + 1}
                        </figcaption>
                      </figure>
                    ) : null
                  )}

                  {resolutionImages.map((img, i) =>
                    img.signed_url ? (
                      <figure key={img.id} className="space-y-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.signed_url}
                          alt={`${issue.title} resolution proof ${i + 1}`}
                          className="h-56 w-full rounded-xl border-2 border-[var(--primary)] object-cover"
                        />
                        <figcaption className="text-xs font-semibold text-[var(--primary-text)]">
                          {t("issueDetail.resolutionTitle")} #{i + 1}
                        </figcaption>
                      </figure>
                    ) : null
                  )}
                </div>
              )}
            </Card>
          )}

          {/* Comments */}
          <Card className="space-y-5 p-6">
            <h2 className="text-lg font-bold text-[var(--text)]">
              {t("issueDetail.commentsTitle")} ({comments.length})
            </h2>

            {comments.length > 0 && (
              <ul className="space-y-3">
                {comments.map((c) => (
                  <li
                    key={c.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                      <strong className="text-[var(--text)]">{c.author_name}</strong>
                      <span>{formatDateTime(c.created_at, locale)}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-[var(--text)]">{c.content}</p>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handlePostComment} className="space-y-3">
              <Textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={t("issueDetail.addCommentPlaceholder")}
                aria-label={t("issueDetail.addCommentPlaceholder")}
                rows={3}
              />
              <Button type="submit" disabled={postingComment || !commentText.trim()}>
                {postingComment ? t("common.loading") : t("issueDetail.postComment")}
              </Button>
            </form>
          </Card>
        </div>

        {/* Sidebar: Department & Timeline */}
        <div className="space-y-6 lg:col-span-4">
          <Card className="space-y-4 p-6">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t("issueDetail.assignedDept")}
              </h2>
              <p className="mt-1 text-base font-bold text-[var(--text)]">
                {issue.department_name || t("issueDetail.unassigned")}
              </p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t("report.category")}
              </h2>
              <p className="mt-1 text-sm font-medium text-[var(--text)]">
                {locale === "hi" ? issue.category_name_hi : issue.category_name_en}
              </p>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-bold text-[var(--text)]">
              {t("issueDetail.timelineTitle")}
            </h2>
            <ol className="mt-4 space-y-4 border-l-2 border-[var(--border)] pl-4">
              {history.map((entry) => (
                <li key={entry.id} className="relative text-sm">
                  <span
                    className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[var(--primary)]"
                    aria-hidden="true"
                  />
                  <p className="font-semibold text-[var(--text)]">
                    {t(`statuses.${entry.new_status}`)}
                  </p>
                  {entry.note && (
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{entry.note}</p>
                  )}
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>{formatDateTime(entry.created_at, locale)}</span>
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      {/* Related Issues */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--text)]">
            {t("issueDetail.relatedTitle")}
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {related.map((item) => (
              <IssueCard key={item.id} issue={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
