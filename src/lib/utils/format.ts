import type { IssuePriority, IssueStatus, Locale } from "@/types/campusfix";

export function formatRelativeTime(dateString: string, locale: Locale): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (locale === "hi") {
    if (diffMins < 1) return "अभी";
    if (diffMins < 60) return `${diffMins} मिनट पहले`;
    if (diffHours < 24) return `${diffHours} घंटे पहले`;
    if (diffDays < 30) return `${diffDays} दिन पहले`;
    return date.toLocaleDateString("hi-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(dateString: string, locale: Locale): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const STATUS_STYLE_MAP: Record<
  IssueStatus,
  { bg: string; text: string; border: string; dot: string }
> = {
  submitted: {
    bg: "bg-slate-100 dark:bg-slate-800/70",
    text: "text-slate-800 dark:text-slate-100",
    border: "border-slate-300 dark:border-slate-600",
    dot: "#475569",
  },
  under_review: {
    bg: "bg-blue-50 dark:bg-blue-950/60",
    text: "text-blue-800 dark:text-blue-200",
    border: "border-blue-300 dark:border-blue-700",
    dot: "#1D4ED8",
  },
  assigned: {
    bg: "bg-indigo-50 dark:bg-indigo-950/60",
    text: "text-indigo-800 dark:text-indigo-200",
    border: "border-indigo-300 dark:border-indigo-700",
    dot: "#4338CA",
  },
  in_progress: {
    bg: "bg-amber-50 dark:bg-amber-950/60",
    text: "text-amber-800 dark:text-amber-200",
    border: "border-amber-300 dark:border-amber-700",
    dot: "#B45309",
  },
  awaiting_verification: {
    bg: "bg-teal-50 dark:bg-teal-950/60",
    text: "text-teal-800 dark:text-teal-200",
    border: "border-teal-300 dark:border-teal-700",
    dot: "#0F766E",
  },
  resolved: {
    bg: "bg-emerald-50 dark:bg-emerald-950/60",
    text: "text-emerald-800 dark:text-emerald-200",
    border: "border-emerald-300 dark:border-emerald-700",
    dot: "#047857",
  },
  reopened: {
    bg: "bg-orange-50 dark:bg-orange-950/60",
    text: "text-orange-800 dark:text-orange-200",
    border: "border-orange-300 dark:border-orange-700",
    dot: "#C2410C",
  },
  rejected: {
    bg: "bg-red-50 dark:bg-red-950/60",
    text: "text-red-800 dark:text-red-200",
    border: "border-red-300 dark:border-red-700",
    dot: "#B91C1C",
  },
};

export const PRIORITY_STYLE_MAP: Record<
  IssuePriority,
  { bg: string; text: string; border: string }
> = {
  low: {
    bg: "bg-slate-100 dark:bg-slate-800/70",
    text: "text-slate-700 dark:text-slate-200",
    border: "border-slate-300 dark:border-slate-600",
  },
  medium: {
    bg: "bg-blue-50 dark:bg-blue-950/60",
    text: "text-blue-800 dark:text-blue-200",
    border: "border-blue-300 dark:border-blue-700",
  },
  high: {
    bg: "bg-amber-50 dark:bg-amber-950/60",
    text: "text-amber-800 dark:text-amber-200",
    border: "border-amber-300 dark:border-amber-700",
  },
  critical: {
    bg: "bg-red-50 dark:bg-red-950/60",
    text: "text-red-800 dark:text-red-200",
    border: "border-red-300 dark:border-red-700",
  },
};

export function getPasswordStrength(password: string): {
  score: number;
  labelKey: "weak" | "fair" | "good" | "strong";
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score, labelKey: "weak" };
  if (score === 2) return { score, labelKey: "fair" };
  if (score === 3) return { score, labelKey: "good" };
  return { score, labelKey: "strong" };
}
