"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Compass, List, Map as MapIcon, MapPin, Search } from "lucide-react";
import { DynamicCampusMap } from "@/components/maps/DynamicCampusMap";
import {
  Button,
  Card,
  EmptyState,
  Input,
  PriorityBadge,
  Select,
  StatusBadge,
} from "@/components/ui/primitives";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { getCampusDefaults } from "@/lib/supabase/config";
import type { CampusLocation, Category, IssueSummary } from "@/types/campusfix";

export function CampusMapPageClient({
  issues,
  locations,
  categories,
}: {
  issues: IssueSummary[];
  locations: CampusLocation[];
  categories: Category[];
}) {
  const { locale, t } = useTranslation();
  const { lowDataMode } = useAccessibility();
  const campusDefaults = getCampusDefaults();

  const [viewMode, setViewMode] = useState<"map" | "list">(
    lowDataMode ? "list" : "map"
  );
  const [forceMapInLowData, setForceMapInLowData] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("");
  const [focusPosition, setFocusPosition] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
  } | null>(null);
  const [geocodeMsg, setGeocodeMsg] = useState<string | null>(null);

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (categoryId && issue.category_id !== categoryId) return false;
      if (status && issue.status !== status) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay =
          `${issue.reference_number} ${issue.title} ${issue.building_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [issues, categoryId, status, searchQuery]);

  async function handleLocationSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    const matchingBuilding = locations.find((b) =>
      b.building_name.toLowerCase().includes(q.toLowerCase())
    );
    if (matchingBuilding) {
      setFocusPosition({
        lat: matchingBuilding.latitude,
        lng: matchingBuilding.longitude,
        zoom: 17,
      });
      setGeocodeMsg(matchingBuilding.building_name);
      return;
    }

    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as {
        results?: Array<{ label: string; latitude: number; longitude: number }>;
        error?: string;
      };
      const first = data.results?.[0];
      if (first) {
        setFocusPosition({ lat: first.latitude, lng: first.longitude, zoom: 16 });
        setGeocodeMsg(first.label);
      } else {
        setGeocodeMsg(data.error || "No location found.");
      }
    } catch {
      setGeocodeMsg("Geocoding unavailable. Showing campus buildings.");
    }
  }

  function handleFitCampus() {
    setFocusPosition({
      lat: campusDefaults.lat,
      lng: campusDefaults.lng,
      zoom: 16,
    });
    setGeocodeMsg(campusDefaults.name);
  }

  const effectiveView = lowDataMode && !forceMapInLowData ? "list" : viewMode;

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold text-[var(--text)]">{t("mapPage.title")}</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("mapPage.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleFitCampus}>
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>{t("mapPage.fitCampus")}</span>
          </Button>

          <div
            role="group"
            aria-label="Map or list toggle"
            className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-0.5"
          >
            <button
              type="button"
              onClick={() => {
                setForceMapInLowData(true);
                setViewMode("map");
              }}
              aria-pressed={effectiveView === "map"}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${
                effectiveView === "map"
                  ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              <span>{t("mapPage.mapView")}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={effectiveView === "list"}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${
                effectiveView === "list"
                  ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
              <span>{t("mapPage.listView")}</span>
            </button>
          </div>
        </div>
      </div>

      {lowDataMode && effectiveView === "list" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-xs text-[var(--text)]">
          <span>{t("mapPage.lowDataNotice")}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setForceMapInLowData(true);
              setViewMode("map");
            }}
          >
            {t("mapPage.mapView")}
          </Button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <Card className="p-4">
        <form onSubmit={handleLocationSearch} className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("mapPage.searchLocation")}
              aria-label={t("mapPage.searchLocation")}
              className="pl-10"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label={t("explore.allCategories")}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">{t("explore.allCategories")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "hi" ? c.name_hi : c.name_en}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label={t("explore.allStatuses")}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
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
          </div>

          <div className="md:col-span-2">
            <Button type="submit" className="w-full">
              {t("mapPage.searchBtn")}
            </Button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
          <span>{t("mapPage.privacyNote")}</span>
          {geocodeMsg && <span className="font-medium text-[var(--primary)]">{geocodeMsg}</span>}
        </div>
      </Card>

      {/* Map or Accessible List View */}
      {effectiveView === "map" ? (
        <DynamicCampusMap
          issues={filteredIssues}
          buildings={locations}
          focusPosition={focusPosition}
          heightClass="h-[520px]"
        />
      ) : filteredIssues.length === 0 ? (
        <EmptyState
          title={t("explore.emptyTitle")}
          description={t("explore.emptyDesc")}
        />
      ) : (
        <div className="space-y-3">
          {filteredIssues.map((issue) => (
            <Card key={issue.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--primary)]">
                    {issue.reference_number}
                  </span>
                  <StatusBadge status={issue.status} label={t(`statuses.${issue.status}`)} />
                  <PriorityBadge
                    priority={issue.priority}
                    label={t(`priorities.${issue.priority}`)}
                  />
                </div>
                <h2 className="text-base font-bold text-[var(--text)]">
                  <Link href={`/issues/${issue.reference_number}`} className="hover:text-[var(--primary)]">
                    {issue.title}
                  </Link>
                </h2>
                <p className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <span>
                    {[issue.building_name, issue.floor, issue.room_number]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </p>
              </div>
              <Link href={`/issues/${issue.reference_number}`}>
                <Button variant="outline" size="sm">
                  {t("report.trackIssueBtn")}
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
