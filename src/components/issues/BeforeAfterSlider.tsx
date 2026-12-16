"use client";

import React, { useState } from "react";
import { MoveHorizontal } from "lucide-react";

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = "Before Repair",
  afterLabel = "After Repair",
  issueTitle,
}: {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  issueTitle: string;
}) {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-3">
      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] select-none">
        {/* After image (base layer) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterUrl}
          alt={`${issueTitle} — ${afterLabel}`}
          className="h-full w-full object-cover"
        />

        {/* Before image (clipped overlay) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeUrl}
            alt={`${issueTitle} — ${beforeLabel}`}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Labels */}
        <span className="absolute left-3 top-3 rounded-lg bg-black/75 px-2.5 py-1 text-xs font-semibold text-white">
          {beforeLabel}
        </span>
        <span className="absolute right-3 top-3 rounded-lg bg-[var(--primary)] px-2.5 py-1 text-xs font-semibold text-white">
          {afterLabel}
        </span>

        {/* Divider line & handle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-white shadow"
          style={{ left: `${position}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[var(--primary)] text-white shadow-md">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Accessible range input for keyboard and touch dragging */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          {beforeLabel}
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="h-2 flex-1 cursor-pointer accent-[var(--primary)]"
        />
        <span className="text-xs font-semibold text-[var(--primary-text)]">
          {afterLabel}
        </span>
      </div>
    </div>
  );
}
