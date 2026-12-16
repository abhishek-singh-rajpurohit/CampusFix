"use client";

import React, { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { useTranslation } from "@/features/i18n/I18nProvider";

function subscribeOnline(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function NetworkStatusBanner() {
  const { locale } = useTranslation();
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-amber-500/40 bg-[var(--warning-bg)] px-4 py-2 text-center text-xs font-medium text-[var(--text)]"
    >
      <span className="inline-flex items-center gap-1.5">
        <WifiOff className="h-3.5 w-3.5 text-[var(--warning)]" aria-hidden="true" />
        <span>
          {locale === "hi"
            ? "आप ऑफ़लाइन हैं। ड्राफ़्ट स्थानीय रूप से सुरक्षित हैं; नेटवर्क लौटते ही पुनः प्रयास करें।"
            : "You are offline. Drafts are saved locally; changes can be submitted once reconnected."}
        </span>
      </span>
    </div>
  );
}
