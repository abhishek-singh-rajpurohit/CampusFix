"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { IssuePriority } from "@/types/campusfix";

export interface ReportDraft {
  title: string;
  categoryId: string;
  description: string;
  priority: IssuePriority;
  locationId: string;
  floor: string;
  roomNumber: string;
  landmark: string;
  hideIdentity: boolean;
  updatedAt: number;
}

const PREFIX = "campusfix_draft_";
const listeners = new Set<() => void>();
let cachedKey: string | null = null;
let cachedRaw: string | null = null;
let cachedDraft: ReportDraft | null = null;

export function clearAllUserDrafts() {
  if (typeof window === "undefined") return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach((k) => window.localStorage.removeItem(k));
    cachedRaw = null;
    cachedDraft = null;
  } catch {
    // Ignore storage failures
  }
  listeners.forEach((fn) => fn());
}

function subscribeDraft(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readDraftSnapshot(storageKey: string | null): ReportDraft | null {
  if (!storageKey || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (storageKey === cachedKey && raw === cachedRaw) return cachedDraft;
    cachedKey = storageKey;
    cachedRaw = raw;
    if (!raw) {
      cachedDraft = null;
      return null;
    }
    const parsed = JSON.parse(raw) as ReportDraft;
    if (parsed.updatedAt && Date.now() - parsed.updatedAt < 86400000) {
      cachedDraft = parsed;
      return parsed;
    }
    window.localStorage.removeItem(storageKey);
    cachedDraft = null;
    return null;
  } catch {
    return null;
  }
}

export function useIssueDraft(userId: string | undefined) {
  const storageKey = userId ? `${PREFIX}${userId}` : null;

  const loadedDraft = useSyncExternalStore(
    subscribeDraft,
    () => readDraftSnapshot(storageKey),
    () => null
  );

  const saveDraft = useCallback(
    (draft: Omit<ReportDraft, "updatedAt">) => {
      if (!storageKey || typeof window === "undefined") return;
      try {
        const payload: ReportDraft = { ...draft, updatedAt: Date.now() };
        const serialized = JSON.stringify(payload);
        cachedKey = storageKey;
        cachedRaw = serialized;
        cachedDraft = payload;
        window.localStorage.setItem(storageKey, serialized);
      } catch {
        // Ignore storage quota errors
      }
      listeners.forEach((fn) => fn());
    },
    [storageKey]
  );

  const clearDraft = useCallback(() => {
    if (!storageKey || typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(storageKey);
      cachedKey = storageKey;
      cachedRaw = null;
      cachedDraft = null;
    } catch {
      // Ignore storage errors
    }
    listeners.forEach((fn) => fn());
  }, [storageKey]);

  return { loadedDraft, saveDraft, clearDraft };
}
