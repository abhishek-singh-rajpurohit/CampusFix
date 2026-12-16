"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, MapPin, Upload, Wrench } from "lucide-react";
import { RealtimeBadge } from "@/components/ui/RealtimeBadge";
import {
  Button,
  Card,
  EmptyState,
  Input,
  PriorityBadge,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { useCampusRealtime } from "@/hooks/useCampusRealtime";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils/format";
import {
  compressImageForUpload,
  validateImageFile,
} from "@/lib/utils/imageCompression";
import type { IssueSummary } from "@/types/campusfix";

function buildResolutionPath(userId: string): string {
  return `${userId}/resolution-${Date.now()}.webp`;
}

export function StaffDashboardClient({
  assignedIssues: initialIssues,
}: {
  assignedIssues: IssueSummary[];
}) {
  const { locale, t } = useTranslation();
  const { user } = useAuth();
  const { pushToast } = useToast();
  const router = useRouter();

  const [localEdits, setLocalEdits] = useState<Record<string, Partial<IssueSummary>>>({});
  const issues = useMemo(
    () => initialIssues.map((i) => ({ ...i, ...(localEdits[i.id] ?? {}) })),
    [initialIssues, localEdits]
  );
  const realtimeStatus = useCampusRealtime({
    tables: ["issues", "issue_assignments"],
    onChange: ({ table, eventType }) => {
      if (table === "issue_assignments" && eventType === "INSERT") {
        pushToast("New maintenance assignment received.", "info");
      }
      setLocalEdits({});
      router.refresh();
    },
  });
  const [urgencyFilter, setUrgencyFilter] = useState("");
  const [tab, setTab] = useState<"active" | "completed">("active");

  const [selectedIssue, setSelectedIssue] = useState<IssueSummary | null>(null);
  const [note, setNote] = useState("");
  const [startNotes, setStartNotes] = useState<Record<string, string>>({});
  const [completionFile, setCompletionFile] = useState<File | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    return issues.filter((i) => {
      const isCompleted =
        i.status === "resolved" || i.status === "awaiting_verification";
      if (tab === "active" && isCompleted) return false;
      if (tab === "completed" && !isCompleted) return false;
      if (urgencyFilter && i.priority !== urgencyFilter) return false;
      return true;
    });
  }, [issues, tab, urgencyFilter]);

  async function handleFileSelect(files: FileList | null) {
    const raw = files?.[0];
    if (!raw) return;
    const err = validateImageFile(raw);
    if (err) {
      pushToast(err, "error");
      return;
    }
    setCompressing(true);
    try {
      const compressed = await compressImageForUpload(raw);
      setCompletionFile(compressed);
    } finally {
      setCompressing(false);
    }
  }

  async function updateProgress(
    issue: IssueSummary,
    nextStatus: "in_progress" | "awaiting_verification"
  ) {
    if (!user) return;
    setSubmitting(true);
    try {
      const resolutionPaths: string[] = [];
      const supabase = createBrowserSupabaseClient();
      if (nextStatus === "awaiting_verification" && completionFile && supabase) {
        const path = buildResolutionPath(user.id);
        const { error: uploadErr } = await supabase.storage
          .from("issue-evidence")
          .upload(path, completionFile, { contentType: completionFile.type });
        if (uploadErr) throw new Error(uploadErr.message);
        resolutionPaths.push(path);
      }

      const resolvedNote =
        nextStatus === "in_progress"
          ? (startNotes[issue.id] || note).trim() || "Maintenance work started on site."
          : note.trim() || "Repair completed; awaiting reporter verification.";

      const res = await fetch("/api/staff/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          issueId: issue.id,
          status: nextStatus,
          note: resolvedNote,
          resolutionPaths,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        pushToast(data.error || t("common.errorGeneric"), "error");
        return;
      }

      setLocalEdits((prev) => ({
        ...prev,
        [issue.id]: { status: nextStatus },
      }));
      setSelectedIssue(null);
      setNote("");
      setCompletionFile(null);
      pushToast("Ticket status updated.", "success");
      router.refresh();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : t("common.errorGeneric"), "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
            <Wrench className="h-7 w-7 text-[var(--primary)]" aria-hidden="true" />
            <span>{t("staff.title")}</span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("staff.subtitle")}</p>
        </div>
        <RealtimeBadge status={realtimeStatus} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
          <button
            type="button"
            onClick={() => setTab("active")}
            aria-pressed={tab === "active"}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold ${
              tab === "active"
                ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {t("staff.activeQueue")}
          </button>
          <button
            type="button"
            onClick={() => setTab("completed")}
            aria-pressed={tab === "completed"}
            className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold ${
              tab === "completed"
                ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {t("staff.completedQueue")}
          </button>
        </div>

        <Select
          aria-label={t("explore.allPriorities")}
          value={urgencyFilter}
          onChange={(e) => setUrgencyFilter(e.target.value)}
          className="sm:w-52"
        >
          <option value="">{t("explore.allPriorities")}</option>
          {(["critical", "high", "medium", "low"] as const).map((p) => (
            <option key={p} value={p}>
              {t(`priorities.${p}`)}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No assignments in this queue"
          description="Assigned campus maintenance tickets will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((issue) => (
            <Card key={issue.id} className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/issues/${issue.reference_number}`}
                  className="font-mono text-xs font-bold text-[var(--primary-text)] hover:underline"
                >
                  {issue.reference_number}
                </Link>
                <div className="flex items-center gap-2">
                  <PriorityBadge
                    priority={issue.priority}
                    label={t(`priorities.${issue.priority}`)}
                  />
                  <StatusBadge status={issue.status} label={t(`statuses.${issue.status}`)} />
                </div>
              </div>

              <div>
                <h2 className="text-base font-bold text-[var(--text)]">{issue.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-[var(--text-secondary)]">
                  {issue.description}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                    {[issue.building_name, issue.floor, issue.room_number, issue.landmark]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {formatRelativeTime(issue.created_at, locale)}
                  </span>
                </div>
                {issue.thumbnail_url && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={issue.thumbnail_url}
                    alt={issue.title}
                    className="mt-3 h-28 w-full rounded-xl border border-[var(--border)] object-cover"
                  />
                )}
              </div>

              {tab === "active" && (
                <div className="space-y-2.5 border-t border-[var(--border)] pt-3">
                  {issue.status === "assigned" && (
                    <Input
                      value={startNotes[issue.id] ?? ""}
                      onChange={(e) =>
                        setStartNotes((prev) => ({ ...prev, [issue.id]: e.target.value }))
                      }
                      aria-label={`Progress note for ${issue.reference_number}`}
                      placeholder="Progress note before starting work (optional)..."
                      className="text-xs"
                    />
                  )}
                  <div className="flex flex-wrap gap-2">
                    {issue.status === "assigned" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={submitting}
                        onClick={() => updateProgress(issue, "in_progress")}
                      >
                        {t("staff.startWork")}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setSelectedIssue(issue)}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t("staff.requestVerification")}</span>
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Completion Upload & Progress Panel */}
      {selectedIssue && (
        <Card className="border-2 border-[var(--primary)] p-6">
          <h2 className="text-lg font-bold text-[var(--text)]">
            {selectedIssue.reference_number} — {selectedIssue.title}
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="staff-note" className="mb-1 block text-sm font-medium text-[var(--text)]">
                Work Summary / Progress Note
              </label>
              <Textarea
                id="staff-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Describe the repair carried out..."
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--text)]">
                {t("staff.uploadCompletion")}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm font-medium text-[var(--text)] hover:border-[var(--primary)]">
                <Upload className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                <span>
                  {completionFile ? completionFile.name : "Choose completion photograph"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setSelectedIssue(null)}>
                {t("common.cancel")}
              </Button>
              <Button
                variant="primary"
                disabled={submitting || compressing}
                onClick={() => updateProgress(selectedIssue, "awaiting_verification")}
              >
                {submitting ? t("common.loading") : t("staff.requestVerification")}
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
