"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { FontScale, ThemeMode } from "@/types/campusfix";

const STORAGE_KEY = "campusfix_a11y";

interface AccessibilityState {
  theme: ThemeMode;
  fontScale: FontScale;
  lowDataMode: boolean;
}

interface AccessibilityContextValue extends AccessibilityState {
  setTheme: (theme: ThemeMode) => void;
  cycleTheme: () => void;
  setFontScale: (scale: FontScale) => void;
  decreaseFont: () => void;
  resetFont: () => void;
  increaseFont: () => void;
  setLowDataMode: (enabled: boolean) => void;
  toggleLowDataMode: () => void;
}

const DEFAULT_STATE: AccessibilityState = {
  theme: "light",
  fontScale: "base",
  lowDataMode: false,
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function applyDomAttributes(state: AccessibilityState) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", state.theme);
  root.setAttribute("data-font-scale", state.fontScale);
  root.setAttribute("data-low-data", String(state.lowDataMode));
  if (state.theme === "dark" || state.theme === "high-contrast") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AccessibilityState>(DEFAULT_STATE);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AccessibilityState>;
        const next: AccessibilityState = {
          theme:
            parsed.theme === "dark" || parsed.theme === "high-contrast" || parsed.theme === "light"
              ? parsed.theme
              : "light",
          fontScale:
            parsed.fontScale === "sm" || parsed.fontScale === "base" || parsed.fontScale === "lg"
              ? parsed.fontScale
              : "base",
          lowDataMode: Boolean(parsed.lowDataMode),
        };
        setState(next);
        applyDomAttributes(next);
        return;
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    applyDomAttributes(DEFAULT_STATE);
  }, []);

  const persist = useCallback((updater: (prev: AccessibilityState) => AccessibilityState) => {
    setState((prev) => {
      const next = updater(prev);
      applyDomAttributes(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write failures
      }
      return next;
    });
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    persist((prev) => ({ ...prev, theme }));
  }, [persist]);

  const cycleTheme = useCallback(() => {
    persist((prev) => {
      const order: ThemeMode[] = ["light", "dark", "high-contrast"];
      const next = order[(order.indexOf(prev.theme) + 1) % order.length];
      return { ...prev, theme: next };
    });
  }, [persist]);

  const setFontScale = useCallback((fontScale: FontScale) => {
    persist((prev) => ({ ...prev, fontScale }));
  }, [persist]);

  const decreaseFont = useCallback(() => {
    persist((prev) => ({
      ...prev,
      fontScale: prev.fontScale === "lg" ? "base" : "sm",
    }));
  }, [persist]);

  const resetFont = useCallback(() => {
    persist((prev) => ({ ...prev, fontScale: "base" }));
  }, [persist]);

  const increaseFont = useCallback(() => {
    persist((prev) => ({
      ...prev,
      fontScale: prev.fontScale === "sm" ? "base" : "lg",
    }));
  }, [persist]);

  const setLowDataMode = useCallback((lowDataMode: boolean) => {
    persist((prev) => ({ ...prev, lowDataMode }));
  }, [persist]);

  const toggleLowDataMode = useCallback(() => {
    persist((prev) => ({ ...prev, lowDataMode: !prev.lowDataMode }));
  }, [persist]);

  return (
    <AccessibilityContext.Provider
      value={{
        ...state,
        setTheme,
        cycleTheme,
        setFontScale,
        decreaseFont,
        resetFont,
        increaseFont,
        setLowDataMode,
        toggleLowDataMode,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error("useAccessibility must be used within AccessibilityProvider");
  }
  return ctx;
}
