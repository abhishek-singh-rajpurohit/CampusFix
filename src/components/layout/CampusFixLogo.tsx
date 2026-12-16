import React from "react";
import { cn } from "@/lib/utils/cn";

export function CampusFixLogo({
  monochrome = false,
  showWordmark = true,
  size = 32,
  className,
}: {
  monochrome?: boolean;
  showWordmark?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer location pin silhouette */}
        <path
          d="M20 3C12.268 3 6 9.268 6 17C6 26.2 17.1 35.8 19.15 37.5C19.64 37.9 20.36 37.9 20.85 37.5C22.9 35.8 34 26.2 34 17C34 9.268 27.732 3 20 3Z"
          fill={monochrome ? "currentColor" : "var(--primary)"}
        />
        {/* Subtle campus roof / pillar reference */}
        <path
          d="M12.5 15.5L20 11L27.5 15.5"
          stroke={monochrome ? "var(--bg)" : "#FFFFFF"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Resolution checkmark inside the pin */}
        <path
          d="M15.2 20.5L18.5 23.8L25.2 17.1"
          stroke={monochrome ? "var(--bg)" : "#D1FAE5"}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-[family-name:var(--font-jakarta)] text-lg font-bold tracking-tight text-[var(--text)]">
          Campus<span className={monochrome ? "" : "text-[var(--primary-text)]"}>Fix</span>
        </span>
      )}
    </span>
  );
}
