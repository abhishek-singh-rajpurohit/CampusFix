"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, MapPin, Users, Wrench } from "lucide-react";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { cn } from "@/lib/utils/cn";

interface SamplePin {
  id: string;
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
}

const SAMPLE_PINS: SamplePin[] = [
  {
    id: "proj",
    x: 56,
    y: 38,
    titleEn: "Projector not working",
    titleHi: "प्रोजेक्टर काम नहीं कर रहा",
    locationEn: "Academic Block B · Room 204",
    locationHi: "अकादमिक ब्लॉक B · कक्ष 204",
    statusKey: "in_progress",
    deptEn: "IT Support",
    deptHi: "IT सहायता",
    affected: 18,
    color: "#B45309",
  },
  {
    id: "water",
    x: 28,
    y: 62,
    titleEn: "Water leakage near library entrance",
    titleHi: "पुस्तकालय प्रवेश द्वार के पास पानी का रिसाव",
    statusKey: "assigned",
    locationEn: "Central Library · Ground Floor",
    locationHi: "केंद्रीय पुस्तकालय · भूतल",
    deptEn: "Plumbing & Water",
    deptHi: "प्लंबिंग व जल",
    affected: 27,
    color: "#1D4ED8",
  },
  {
    id: "ramp",
    x: 76,
    y: 68,
    titleEn: "Wheelchair ramp railing repaired",
    titleHi: "व्हीलचेयर रैंप रेलिंग की मरम्मत पूर्ण",
    statusKey: "resolved",
    locationEn: "Science Block · East Entry",
    locationHi: "विज्ञान ब्लॉक · पूर्वी प्रवेश",
    deptEn: "Civil Maintenance",
    deptHi: "सिविल रखरखाव",
    affected: 12,
    color: "#047857",
  },
];

export function HeroInteractivePreview() {
  const { locale, t } = useTranslation();
  const [activeId, setActiveId] = useState<string>("proj");
  const active = SAMPLE_PINS.find((p) => p.id === activeId) ?? SAMPLE_PINS[0];

  return (
    <div className="relative rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-lg sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)]">
          <MapPin className="h-3 w-3 text-[var(--primary)]" aria-hidden="true" />
          {t("landing.previewBadge")}
        </span>
        <span className="text-[11px] font-medium text-[var(--text-secondary)]">
          CF-2026-0104
        </span>
      </div>

      {/* Stylized vector campus map */}
      <div className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]">
        <svg
          viewBox="0 0 420 250"
          className="h-56 w-full sm:h-64"
          role="img"
          aria-label="Illustrative campus map showing active maintenance markers"
        >
          {/* Campus pathways */}
          <rect width="420" height="250" fill="var(--surface-muted)" />
          <path
            d="M0 130 Q 160 110, 420 140"
            stroke="var(--border)"
            strokeWidth="12"
            fill="none"
          />
          <path
            d="M170 0 L 195 250"
            stroke="var(--border)"
            strokeWidth="10"
            fill="none"
          />
          {/* Stylized campus buildings */}
          <rect
            x="44"
            y="120"
            width="105"
            height="62"
            rx="8"
            fill="var(--surface)"
            stroke="var(--border)"
            strokeWidth="2"
          />
          <rect
            x="198"
            y="42"
            width="124"
            height="68"
            rx="8"
            fill="var(--surface)"
            stroke="var(--border)"
            strokeWidth="2"
          />
          <rect
            x="275"
            y="148"
            width="108"
            height="66"
            rx="8"
            fill="var(--surface)"
            stroke="var(--border)"
            strokeWidth="2"
          />
          <text
            x="96"
            y="156"
            textAnchor="middle"
            fontSize="10"
            fill="var(--text-secondary)"
            fontWeight="600"
          >
            Library
          </text>
          <text
            x="260"
            y="80"
            textAnchor="middle"
            fontSize="10"
            fill="var(--text-secondary)"
            fontWeight="600"
          >
            Academic Block B
          </text>
          <text
            x="329"
            y="185"
            textAnchor="middle"
            fontSize="10"
            fill="var(--text-secondary)"
            fontWeight="600"
          >
            Science Block
          </text>
        </svg>

        {/* Interactive building marker buttons */}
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
                "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white p-2 shadow-md transition-transform",
                isSelected ? "scale-115 ring-2 ring-[var(--primary)]" : "hover:scale-105"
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

      {/* Overlapping Issue Detail Card */}
      <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[var(--text)]">
              {locale === "hi" ? active.titleHi : active.titleEn}
            </h3>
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
          <span className="inline-flex items-center gap-1 font-medium text-[var(--primary)]">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {locale === "hi"
              ? `${active.affected} छात्र प्रभावित`
              : `${active.affected} students affected`}
          </span>
        </div>

        {/* Mini resolution timeline */}
        <ol className="mt-3.5 space-y-1.5 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-secondary)]">
          <li className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" aria-hidden="true" />
            <span>{t("landing.previewTimeline1")}</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" aria-hidden="true" />
            <span>{t("landing.previewTimeline2")}</span>
          </li>
          <li className="flex items-center gap-2 font-medium text-[var(--text)]">
            <Clock className="h-3 w-3 text-[var(--warning)]" aria-hidden="true" />
            <span>{t("landing.previewTimeline3")}</span>
          </li>
        </ol>
      </div>
    </div>
  );
}
