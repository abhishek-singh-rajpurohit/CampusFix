"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, MapPin, Users, Wrench } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { cn } from "@/lib/utils/cn";

interface SamplePin {
  id: string;
  ref: string;
  x: number;
  y: number;
  titleEn: string;
  titleHi: string;
  locationEn: string;
  locationHi: string;
  statusKey: "in_progress" | "assigned" | "resolved";
  deptEn: string;
  deptHi: string;
  affected: number;
  color: string;
  stepActive: number;
}

const SAMPLE_PINS: SamplePin[] = [
  {
    id: "proj",
    ref: "CF-2026-0104",
    x: 68,
    y: 20,
    titleEn: "Projector not working",
    titleHi: "प्रोजेक्टर काम नहीं कर रहा",
    locationEn: "Academic Block B · Room 204",
    locationHi: "अकादमिक ब्लॉक B · कक्ष 204",
    statusKey: "in_progress",
    deptEn: "IT Support",
    deptHi: "IT सहायता",
    affected: 18,
    color: "#B45309",
    stepActive: 2,
  },
  {
    id: "water",
    ref: "CF-2026-0109",
    x: 16,
    y: 52,
    titleEn: "Water leakage near library entrance",
    titleHi: "पुस्तकालय प्रवेश द्वार के पास पानी का रिसाव",
    statusKey: "assigned",
    locationEn: "Central Library · Ground Floor",
    locationHi: "केंद्रीय पुस्तकालय · भूतल",
    deptEn: "Plumbing & Water",
    deptHi: "प्लंबिंग व जल",
    affected: 27,
    color: "#1D4ED8",
    stepActive: 1,
  },
  {
    id: "ramp",
    ref: "CF-2026-0098",
    x: 84,
    y: 61,
    titleEn: "Wheelchair ramp railing repaired",
    titleHi: "व्हीलचेयर रैंप रेलिंग की मरम्मत पूर्ण",
    statusKey: "resolved",
    locationEn: "Science Block · East Entry",
    locationHi: "विज्ञान ब्लॉक · पूर्वी प्रवेश",
    deptEn: "Civil Maintenance",
    deptHi: "सिविल रखरखाव",
    affected: 12,
    color: "#047857",
    stepActive: 3,
  },
];

export function HeroInteractivePreview() {
  const { locale, t } = useTranslation();
  const { lowDataMode } = useAccessibility();
  const [activeId, setActiveId] = useState<string>("proj");
  const [timelinePulse, setTimelinePulse] = useState<number>(2);
  const active = SAMPLE_PINS.find((p) => p.id === activeId) ?? SAMPLE_PINS[0];

  useEffect(() => {
    if (lowDataMode) return;
    const id = window.setInterval(() => {
      setTimelinePulse((prev) => (prev + 1) % 3);
    }, 2600);
    return () => window.clearInterval(id);
  }, [lowDataMode]);

  const timelineSteps = [
    t("landing.previewTimeline1"),
    t("landing.previewTimeline2"),
    t("landing.previewTimeline3"),
  ];

  return (
    <div className="relative pb-6 lg:pb-10">
      {/* Main illustrated campus map card */}
      <div
        className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
            <MapPin className="h-3 w-3 text-[var(--primary-text)]" aria-hidden="true" />
            {t("landing.previewBadge")}
          </span>
          <span className="font-mono text-[11px] font-semibold text-[var(--primary-text)]">
            {active.ref}
          </span>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]">
          <svg
            viewBox="0 0 460 280"
            className="h-48 w-full sm:h-64 lg:h-[17.5rem]"
            role="img"
            aria-label="Illustrative campus map showing interactive building issue markers"
          >
            <rect width="460" height="280" fill="var(--surface-muted)" />
            {/* Campus lawns */}
            <ellipse cx="145" cy="95" rx="72" ry="42" fill="#047857" fillOpacity="0.09" />
            <ellipse cx="325" cy="215" rx="88" ry="44" fill="#047857" fillOpacity="0.09" />
            {/* Campus walkways + subtle dashed centerline */}
            <path
              d="M0 148 Q 190 120, 460 154"
              stroke="var(--border)"
              strokeWidth="14"
              fill="none"
            />
            <path
              d="M0 148 Q 190 120, 460 154"
              stroke="var(--surface)"
              strokeWidth="1.5"
              strokeDasharray="6 6"
              fill="none"
              opacity="0.7"
            />
            <path
              d="M188 0 L 214 280"
              stroke="var(--border)"
              strokeWidth="12"
              fill="none"
            />
            {/* Campus buildings with architectural accents */}
            <rect
              x="40"
              y="136"
              width="114"
              height="68"
              rx="10"
              fill="var(--surface)"
              stroke="var(--border)"
              strokeWidth="2"
            />
            <rect x="52" y="146" width="24" height="5" rx="2.5" fill="var(--primary)" fillOpacity="0.3" />
            <rect x="82" y="146" width="24" height="5" rx="2.5" fill="var(--border)" />
            <rect
              x="212"
              y="40"
              width="138"
              height="74"
              rx="10"
              fill="var(--surface)"
              stroke="var(--border)"
              strokeWidth="2"
            />
            <rect x="226" y="51" width="32" height="5" rx="2.5" fill="var(--primary)" fillOpacity="0.3" />
            <rect x="264" y="51" width="32" height="5" rx="2.5" fill="var(--border)" />
            <rect
              x="298"
              y="162"
              width="120"
              height="70"
              rx="10"
              fill="var(--surface)"
              stroke="var(--border)"
              strokeWidth="2"
            />
            <rect x="312" y="173" width="28" height="5" rx="2.5" fill="var(--primary)" fillOpacity="0.3" />
            <rect x="346" y="173" width="28" height="5" rx="2.5" fill="var(--border)" />
            <text
              x="97"
              y="186"
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-secondary)"
              fontWeight="600"
            >
              Central Library
            </text>
            <text
              x="281"
              y="92"
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-secondary)"
              fontWeight="600"
            >
              Academic Block B
            </text>
            <text
              x="358"
              y="212"
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-secondary)"
              fontWeight="600"
            >
              Science Block
            </text>
          </svg>

          {SAMPLE_PINS.map((pin) => {
            const isSelected = pin.id === active.id;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => setActiveId(pin.id)}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                aria-label={locale === "hi" ? pin.titleHi : pin.titleEn}
                aria-pressed={isSelected}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white p-2 shadow-md transition-transform duration-150",
                  isSelected ? "scale-125 ring-2 ring-[var(--primary)]" : "hover:scale-110"
                )}
              >
                <span
                  className="block h-3 w-3 rounded-full"
                  style={{ backgroundColor: pin.color }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Overlapping Floating Issue Details & Animated Resolution Timeline */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={lowDataMode ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={lowDataMode ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: lowDataMode ? 0 : 0.22 }}
          className="relative mt-4 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 lg:-mt-12 lg:ml-8 lg:mr-2"
          style={{ boxShadow: "var(--shadow-float)" }}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                {locale === "hi" ? active.titleHi : active.titleEn}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {locale === "hi" ? active.locationHi : active.locationEn}
              </p>
            </div>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-white"
              style={{ backgroundColor: active.color }}
            >
              {active.statusKey === "resolved" ? (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Wrench className="h-3 w-3" aria-hidden="true" />
              )}
              {t(`statuses.${active.statusKey}`)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span>
              {locale === "hi" ? `विभाग: ${active.deptHi}` : `Department: ${active.deptEn}`}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary-text)]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {locale === "hi"
                ? `${active.affected} छात्र प्रभावित`
                : `${active.affected} students affected`}
            </span>
          </div>

          <ol className="mt-3.5 space-y-2 border-t border-[var(--border)] pt-3 text-xs">
            {timelineSteps.map((label, idx) => {
              const highlighted = idx === timelinePulse || idx <= active.stepActive;
              return (
                <li
                  key={label}
                  className={cn(
                    "flex items-center gap-2 transition-colors duration-200",
                    highlighted
                      ? "font-medium text-[var(--text)]"
                      : "text-[var(--text-secondary)]"
                  )}
                >
                  {idx === 2 ? (
                    <Clock
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        highlighted ? "text-[var(--warning)]" : "text-[var(--text-secondary)]"
                      )}
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        highlighted ? "bg-[var(--primary)]" : "bg-[var(--border)]"
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
