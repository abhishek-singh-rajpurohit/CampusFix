"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  ThumbsUp,
  Trash2,
  Upload,
} from "lucide-react";
import { DynamicCampusMap } from "@/components/maps/DynamicCampusMap";
import {
  Button,
  Card,
  Input,
  Select,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { useToast } from "@/components/ui/ToastProvider";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useAuth } from "@/features/auth/AuthProvider";
import { useTranslation } from "@/features/i18n/I18nProvider";
import { suggestIssueClassification } from "@/features/issues/lifecycle";
import { useIssueDraft } from "@/hooks/useIssueDraft";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { getCampusDefaults } from "@/lib/supabase/config";
import { cn } from "@/lib/utils/cn";
import { fetchWithRetry } from "@/lib/utils/fetchWithRetry";
import { formatRelativeTime } from "@/lib/utils/format";
import {
  compressImageForUpload,
  validateImageFile,
} from "@/lib/utils/imageCompression";
import type {
  CampusLocation,
  Category,
  IssuePriority,
  IssueStatus,
} from "@/types/campusfix";

interface SimilarIssueMatch {
  id: string;
  reference_number: string;
  title: string;
  status: IssueStatus;
  building_name: string;
  floor?: string | null;
  room_number?: string | null;
  created_at?: string | null;
  vote_count: number;
  has_voted?: boolean;
  similarity_score: number;
  match_reason: string;
}

interface LocalPreviewImage {
  id: string;
  file: File;
  previewUrl: string;
}

export function ReportIssueWizard({
  categories,
  locations,
}: {
  categories: Category[];
  locations: CampusLocation[];
}) {
  const { locale, t } = useTranslation();
  const { lowDataMode } = useAccessibility();
  const { user, configured } = useAuth();
  const { pushToast } = useToast();
  const campusDefaults = getCampusDefaults();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<IssuePriority>("medium");

  const [locationId, setLocationId] = useState("");
  const [floor, setFloor] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [landmark, setLandmark] = useState("");
  const [selectedCoords, setSelectedCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [geoQuery, setGeoQuery] = useState("");
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const [images, setImages] = useState<LocalPreviewImage[]>([]);
  const [duplicates, setDuplicates] = useState<SimilarIssueMatch[]>([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [hideIdentity, setHideIdentity] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [createdIssue, setCreatedIssue] = useState<{
    id: string;
    reference_number: string;
  } | null>(null);
  const [draftDismissed, setDraftDismissed] = useState(false);

  const { loadedDraft, saveDraft, clearDraft } = useIssueDraft(user?.id);

  function persistDraftSnapshot(overrides?: Partial<{
    title: string;
    categoryId: string;
    description: string;
    priority: IssuePriority;
    locationId: string;
    floor: string;
    roomNumber: string;
    landmark: string;
    hideIdentity: boolean;
  }>) {
    saveDraft({
      title: overrides?.title ?? title,
      categoryId: overrides?.categoryId ?? categoryId,
      description: overrides?.description ?? description,
      priority: overrides?.priority ?? priority,
      locationId: overrides?.locationId ?? locationId,
      floor: overrides?.floor ?? floor,
      roomNumber: overrides?.roomNumber ?? roomNumber,
      landmark: overrides?.landmark ?? landmark,
      hideIdentity: overrides?.hideIdentity ?? hideIdentity,
    });
  }

  function applySavedDraft() {
    if (!loadedDraft) return;
    setTitle(loadedDraft.title);
    setCategoryId(loadedDraft.categoryId);
    setDescription(loadedDraft.description);
    setPriority(loadedDraft.priority);
    setLocationId(loadedDraft.locationId);
    setFloor(loadedDraft.floor);
    setRoomNumber(loadedDraft.roomNumber);
    setLandmark(loadedDraft.landmark);
    setHideIdentity(loadedDraft.hideIdentity);
    setDraftDismissed(true);
    pushToast("Saved draft restored.", "info");
  }

  const suggestion = useMemo(
    () => suggestIssueClassification(title, description),
    [title, description]
  );

  const suggestedCategory = useMemo(() => {
    if (!suggestion) return null;
    return categories.find(
      (c) => c.name_en.toLowerCase() === suggestion.categoryNameEn.toLowerCase()
    );
  }, [suggestion, categories]);

  const selectedBuilding = useMemo(
    () => locations.find((l) => l.id === locationId) ?? null,
    [locations, locationId]
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  );

  function handleBuildingChange(nextId: string) {
    setLocationId(nextId);
    const found = locations.find((l) => l.id === nextId);
    if (found) {
      setSelectedCoords({ lat: found.latitude, lng: found.longitude });
    }
  }

  async function handleGeocodeSearch() {
    if (geoQuery.trim().length < 2) return;
    setGeoStatus(t("common.loading"));
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(geoQuery.trim())}`);
      const data = (await res.json()) as {
        results?: Array<{ label: string; latitude: number; longitude: number }>;
        error?: string;
      };
      const first = data.results?.[0];
      if (first) {
        setSelectedCoords({ lat: first.latitude, lng: first.longitude });
        setGeoStatus(first.label);
      } else {
        setGeoStatus(data.error || "No matching place found. Select a building above.");
      }
    } catch {
      setGeoStatus("Location lookup failed. Use manual building selection.");
    }
  }

  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList) return;
    setStepError(null);

    const remaining = 3 - images.length;
    if (remaining <= 0) {
      setStepError("Maximum 3 photographs allowed.");
      return;
    }

    const nextItems: LocalPreviewImage[] = [];
    for (const rawFile of Array.from(fileList).slice(0, remaining)) {
      const err = validateImageFile(rawFile);
      if (err) {
        setStepError(err);
        continue;
      }
      const compressed = await compressImageForUpload(rawFile);
      nextItems.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file: compressed,
        previewUrl: URL.createObjectURL(compressed),
      });
    }

    setImages((prev) => [...prev, ...nextItems]);
  }

  function removeImage(id: string) {
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }

  async function goToNextStep() {
    setStepError(null);

    if (step === 1) {
      if (title.trim().length < 5) {
        setStepError("Please enter a clear issue title (at least 5 characters).");
        return;
      }
      if (!categoryId) {
        setStepError("Please select an issue category.");
        return;
      }
      if (description.trim().length < 15) {
        setStepError("Please describe the problem (at least 15 characters).");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!locationId && !landmark.trim()) {
        setStepError("Select a campus building or provide a landmark.");
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      setStep(4);
      setCheckingDuplicates(true);
      try {
        const res = await fetch("/api/issues/duplicates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            categoryId: categoryId || null,
            locationId: locationId || null,
            roomNumber: roomNumber.trim() || null,
          }),
        });
        const data = (await res.json()) as { matches?: SimilarIssueMatch[] };
        setDuplicates(data.matches ?? []);
      } catch {
        setDuplicates([]);
      } finally {
        setCheckingDuplicates(false);
      }
      return;
    }

    if (step === 4) {
      setStep(5);
    }
  }

  async function supportExistingIssue(match: SimilarIssueMatch) {
    if (match.has_voted) {
      pushToast(t("explore.supportedBtn"), "info");
      return;
    }
    const res = await fetch(`/api/issues/${match.id}/vote`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { voted?: boolean; vote_count?: number };
      setDuplicates((prev) =>
        prev.map((item) =>
          item.id === match.id
            ? {
                ...item,
                has_voted: Boolean(data.voted ?? true),
                vote_count: data.vote_count ?? item.vote_count + 1,
              }
            : item
        )
      );
      clearDraft();
      pushToast(`Supported ${match.reference_number}`, "success");
    } else {
      pushToast(t("common.errorGeneric"), "error");
    }
  }

  async function handleFinalSubmit() {
    if (submitLockRef.current || submitting) return;
    setStepError(null);
    if (!user) {
      setStepError("Please sign in to submit a report.");
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const uploadedPaths: string[] = [];

      if (supabase && images.length > 0) {
        for (const item of images) {
          const path = `${user.id}/${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 7)}.webp`;
          const { error: uploadErr } = await supabase.storage
            .from("issue-evidence")
            .upload(path, item.file, { contentType: item.file.type });

          if (uploadErr) {
            throw new Error(`Image upload failed: ${uploadErr.message}`);
          }
          uploadedPaths.push(path);
        }
      }

      const res = await fetchWithRetry("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          categoryId,
          locationId: locationId || null,
          floor: floor.trim() || null,
          roomNumber: roomNumber.trim() || null,
          landmark: landmark.trim() || null,
          latitude: selectedCoords?.lat ?? null,
          longitude: selectedCoords?.lng ?? null,
          priority,
          hideReporterIdentity: hideIdentity,
          storagePaths: uploadedPaths,
        }),
      });

      const data = (await res.json()) as {
        id?: string;
        reference_number?: string;
        error?: string;
      };

      if (!res.ok || !data.reference_number) {
        throw new Error(data.error || "Failed to submit report");
      }

      clearDraft();
      setCreatedIssue({
        id: data.id || "",
        reference_number: data.reference_number,
      });
      pushToast(`${t("report.successTitle")}: ${data.reference_number}`, "success");
    } catch (err) {
      setStepError(err instanceof Error ? err.message : t("common.errorGeneric"));
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  if (createdIssue) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--success-bg)] text-[var(--primary)]">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[var(--text)]">{t("report.successTitle")}</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {t("report.successReference")}{" "}
          <strong className="font-mono text-[var(--primary)]">
            {createdIssue.reference_number}
          </strong>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/issues/${createdIssue.reference_number}`}>
            <Button variant="primary">{t("report.trackIssueBtn")}</Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="outline">{t("nav.dashboard")}</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const stepLabels = [
    t("report.step1"),
    t("report.step2"),
    t("report.step3"),
    t("report.step4"),
    t("report.step5"),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
          {t("report.pageTitle")}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("report.pageSubtitle")}</p>
      </div>

      {!configured && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/40 bg-[var(--warning-bg)] p-4 text-xs text-[var(--text)]"
        >
          Configure Supabase credentials in <code>.env.local</code> and run the database
          migration before submitting live reports.
        </div>
      )}

      {loadedDraft && !draftDismissed && !title && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--primary)]/30 bg-[var(--surface-muted)] p-3.5 text-xs">
          <span>
            Unsaved report draft found for your account:{" "}
            <strong>{loadedDraft.title || "Untitled draft"}</strong>
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="primary" onClick={applySavedDraft}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore Draft</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                clearDraft();
                setDraftDismissed(true);
              }}
            >
              Discard
            </Button>
          </div>
        </div>
      )}

      {/* Stepper */}
      <nav aria-label="Report progress">
        <ol className="grid grid-cols-5 gap-2">
          {stepLabels.map((label, index) => {
            const num = (index + 1) as 1 | 2 | 3 | 4 | 5;
            const active = step === num;
            const completed = step > num;
            return (
              <li
                key={label}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex flex-col items-center rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition-colors",
                  active &&
                    "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]",
                  completed &&
                    "border-[var(--primary)]/40 bg-[var(--surface-muted)] text-[var(--primary)]",
                  !active &&
                    !completed &&
                    "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
                )}
              >
                <span className="font-mono text-[11px]">0{num}</span>
                <span className="mt-0.5 hidden truncate sm:inline">{label}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {stepError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--error)]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{stepError}</span>
        </div>
      )}

      <Card className="p-6 sm:p-8">
        {/* Step 1: Describe */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label htmlFor="issue-title" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                {t("report.issueTitle")} *
              </label>
              <Input
                id="issue-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  persistDraftSnapshot({ title: e.target.value });
                }}
                placeholder={t("report.issueTitlePlaceholder")}
              />
            </div>

            <div>
              <label htmlFor="issue-desc" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                {t("report.description")} *
              </label>
              <Textarea
                id="issue-desc"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  persistDraftSnapshot({ description: e.target.value });
                }}
                placeholder={t("report.descriptionPlaceholder")}
              />
            </div>

            {suggestedCategory && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--primary)]/30 bg-[var(--surface-muted)] p-3.5 text-xs">
                <div className="flex items-center gap-2 text-[var(--text)]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                  <span>
                    {t("report.suggestedHint")}:{" "}
                    <strong className="text-[var(--primary-text)]">
                      {locale === "hi"
                        ? suggestedCategory.name_hi
                        : suggestedCategory.name_en}
                    </strong>{" "}
                    ·{" "}
                    <span className="font-semibold text-[var(--primary-text)]">
                      {suggestion?.departmentName}
                    </span>
                  </span>
                </div>
                {suggestedCategory.id !== categoryId && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCategoryId(suggestedCategory.id);
                      if (suggestion) setPriority(suggestion.priority);
                    }}
                  >
                    {t("report.applySuggestion")}
                  </Button>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="issue-cat" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                  {t("report.category")} *
                </label>
                <Select
                  id="issue-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">{t("report.selectCategory")}</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {locale === "hi" ? cat.name_hi : cat.name_en}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label htmlFor="issue-priority" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                  {t("report.urgency")}
                </label>
                <Select
                  id="issue-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as IssuePriority)}
                >
                  <option value="low">{t("priorities.low")}</option>
                  <option value="medium">{t("priorities.medium")}</option>
                  <option value="high">{t("priorities.high")}</option>
                  <option value="critical">{t("priorities.critical")}</option>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Location */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="loc-building" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                  {t("report.building")} *
                </label>
                <Select
                  id="loc-building"
                  value={locationId}
                  onChange={(e) => handleBuildingChange(e.target.value)}
                >
                  <option value="">{t("report.selectBuilding")}</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.building_name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label htmlFor="loc-floor" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                  {t("report.floor")}
                </label>
                <Input
                  id="loc-floor"
                  list="floor-presets"
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                  placeholder={t("report.floorPlaceholder")}
                />
                <datalist id="floor-presets">
                  <option value="Ground Floor" />
                  <option value="First Floor" />
                  <option value="Second Floor" />
                  <option value="Third Floor" />
                  <option value="Fourth Floor" />
                </datalist>
              </div>

              <div>
                <label htmlFor="loc-room" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                  {t("report.room")}
                </label>
                <Input
                  id="loc-room"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder={t("report.roomPlaceholder")}
                />
              </div>

              <div>
                <label htmlFor="loc-landmark" className="mb-1.5 block text-sm font-medium text-[var(--text)]">
                  {t("report.landmark")}
                </label>
                <Input
                  id="loc-landmark"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder={t("report.landmarkPlaceholder")}
                />
              </div>
            </div>

            {!lowDataMode ? (
              <div className="space-y-3 border-t border-[var(--border)] pt-4">
                <p className="text-xs text-[var(--text-secondary)]">
                  {t("report.mapSelectHint")}
                </p>
                <div className="flex gap-2">
                  <Input
                    value={geoQuery}
                    onChange={(e) => setGeoQuery(e.target.value)}
                    placeholder={t("mapPage.searchLocation")}
                    aria-label={t("mapPage.searchLocation")}
                  />
                  <Button variant="outline" onClick={handleGeocodeSearch}>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>{t("mapPage.searchBtn")}</span>
                  </Button>
                </div>
                {geoStatus && (
                  <p className="text-xs text-[var(--text-secondary)]">{geoStatus}</p>
                )}
                <DynamicCampusMap
                  buildings={locations}
                  selectedPosition={selectedCoords}
                  focusPosition={
                    selectedCoords
                      ? { ...selectedCoords, zoom: 17 }
                      : { lat: campusDefaults.lat, lng: campusDefaults.lng, zoom: 16 }
                  }
                  onSelectPosition={(lat, lng) => setSelectedCoords({ lat, lng })}
                  heightClass="h-72"
                />
              </div>
            ) : (
              <p className="rounded-xl bg-[var(--surface-muted)] p-3 text-xs text-[var(--text-secondary)]">
                {t("mapPage.lowDataNotice")}
              </p>
            )}
          </div>
        )}

        {/* Step 3: Evidence */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[var(--text)]">{t("report.uploadTitle")}</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{t("report.uploadLimit")}</p>
            </div>

            <div className="rounded-xl border border-amber-500/40 bg-[var(--warning-bg)] p-3.5 text-xs text-[var(--text)]">
              {t("report.privacyReminder")}
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-muted)] px-6 py-10 text-center hover:border-[var(--primary)]">
              <div className="flex items-center gap-2 text-[var(--primary)]">
                <Upload className="h-6 w-6" aria-hidden="true" />
                <Camera className="h-6 w-6" aria-hidden="true" />
              </div>
              <span className="mt-3 text-sm font-semibold text-[var(--text)]">
                {t("report.choosePhotos")}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                multiple
                className="sr-only"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
            </label>

            {images.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-3">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.previewUrl}
                      alt={`Uploaded evidence ${idx + 1}`}
                      className="h-40 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      aria-label={t("report.removePhoto")}
                      className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/70 text-white hover:bg-red-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 4: Duplicate Detection */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[var(--text)]">{t("report.duplicateTitle")}</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {t("report.duplicateSubtitle")}
              </p>
            </div>

            {checkingDuplicates ? (
              <p className="py-6 text-sm text-[var(--text-secondary)]">{t("common.loading")}</p>
            ) : duplicates.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/30 bg-[var(--success-bg)] p-4 text-sm text-[var(--text)]">
                {t("report.noDuplicates")}
              </div>
            ) : (
              <div className="space-y-3">
                {duplicates.map((match) => (
                  <Card key={match.id} className="border-[var(--primary)]/30 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--primary-text)]">
                            {match.reference_number}
                          </span>
                          <StatusBadge
                            status={match.status}
                            label={t(`statuses.${match.status}`)}
                          />
                          <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                            {match.vote_count} {t("explore.supporters")}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[var(--text)]">
                          {match.title}
                        </h3>
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                            {[match.building_name, match.floor, match.room_number]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                          {match.created_at && (
                            <span className="inline-flex items-center gap-1">
                              · <Clock className="h-3 w-3" aria-hidden="true" />
                              {formatRelativeTime(match.created_at, locale)}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">{match.match_reason}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          variant={match.has_voted ? "primary" : "outline"}
                          disabled={Boolean(match.has_voted)}
                          onClick={() => supportExistingIssue(match)}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {match.has_voted
                              ? `${t("explore.supportedBtn")} (${match.vote_count})`
                              : `${t("explore.affectedBtn")} (${match.vote_count})`}
                          </span>
                        </Button>
                        <Link
                          href={`/issues/${match.reference_number}`}
                          className="inline-flex h-9 items-center rounded-xl border border-[var(--border)] px-3 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)]"
                        >
                          {t("report.trackIssueBtn")}
                        </Link>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 5: Review & Submit */}
        {step === 5 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[var(--text)]">{t("report.reviewTitle")}</h2>

            <dl className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t("report.issueTitle")}
                </dt>
                <dd className="mt-0.5 font-semibold text-[var(--text)]">{title}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t("report.category")}
                </dt>
                <dd className="mt-0.5 text-[var(--text)]">
                  {selectedCategory
                    ? locale === "hi"
                      ? selectedCategory.name_hi
                      : selectedCategory.name_en
                    : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t("issueDetail.locationLabel")}
                </dt>
                <dd className="mt-0.5 flex items-center gap-1 text-[var(--text)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <span>
                    {[selectedBuilding?.building_name, floor, roomNumber, landmark]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t("report.urgency")}
                </dt>
                <dd className="mt-0.5 text-[var(--text)]">{t(`priorities.${priority}`)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t("report.description")}
                </dt>
                <dd className="mt-0.5 whitespace-pre-line text-[var(--text)]">{description}</dd>
              </div>
            </dl>

            <label className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-3.5 text-sm text-[var(--text)]">
              <input
                type="checkbox"
                checked={hideIdentity}
                onChange={(e) => setHideIdentity(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--primary)]"
              />
              <span>{t("report.hideIdentity")}</span>
            </label>
          </div>
        )}

        {/* Navigation buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
          {step > 1 ? (
            <Button
              variant="outline"
              onClick={() => setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4 | 5)}
            >
              {t("report.backBtn")}
            </Button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <Button variant="primary" onClick={goToNextStep}>
              {step === 4 ? t("report.continueAnyway") : t("report.nextBtn")}
            </Button>
          ) : (
            <Button variant="primary" disabled={submitting} onClick={handleFinalSubmit}>
              {submitting ? t("report.submitting") : t("report.submitBtn")}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
