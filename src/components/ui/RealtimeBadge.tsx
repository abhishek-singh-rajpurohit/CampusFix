"use client";

import React from "react";
import { Radio } from "lucide-react";
import type { RealtimeStatus } from "@/hooks/useCampusRealtime";
import { cn } from "@/lib/utils/cn";

export function RealtimeBadge({ status }: { status: RealtimeStatus }) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
        status === "live" &&
          "border-emerald-500/40 bg-[var(--success-bg)] text-[var(--primary-text)]",
        status === "reconnecting" &&
          "border-amber-500/40 bg-[var(--warning-bg)] text-[var(--warning)]",
        status === "offline" &&
          "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-secondary)]"
      )}
    >
      <Radio
        className={cn("h-3 w-3", status === "live" && "animate-pulse")}
        aria-hidden="true"
      />
      <span>
        {status === "live"
          ? "Live Sync"
          : status === "reconnecting"
          ? "Reconnecting..."
          : "Manual Refresh"}
      </span>
    </span>
  );
}
