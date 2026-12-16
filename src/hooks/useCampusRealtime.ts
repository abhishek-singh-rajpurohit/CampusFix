"use client";

import { useEffect, useRef, useState } from "react";
import { useAccessibility } from "@/features/accessibility/AccessibilityProvider";
import { useAuth } from "@/features/auth/AuthProvider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export type RealtimeStatus = "live" | "reconnecting" | "offline";

export function useCampusRealtime(options: {
  tables: Array<
    | "issues"
    | "issue_assignments"
    | "issue_history"
    | "comments"
    | "notifications"
    | "issue_votes"
    | "issue_images"
  >;
  filter?: string;
  onChange: (payload: { table: string; eventType: string }) => void;
  enabled?: boolean;
  fallbackIntervalMs?: number;
}) {
  const { user, configured } = useAuth();
  const { lowDataMode } = useAccessibility();
  const [connStatus, setConnStatus] = useState<RealtimeStatus>("offline");
  const onChangeRef = useRef(options.onChange);

  useEffect(() => {
    onChangeRef.current = options.onChange;
  }, [options.onChange]);

  const userId = user?.id ?? null;
  const tablesKey = options.tables.join(",");
  const enabled = options.enabled ?? true;
  const shouldConnect = Boolean(configured && userId && enabled && !lowDataMode);
  const fallbackMs = options.fallbackIntervalMs ?? 8000;

  useEffect(() => {
    if (!shouldConnect || !userId) return;

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const tableList = tablesKey.split(",").filter(Boolean);
    const channelName = `campusfix-${tablesKey}-${userId.slice(0, 8)}`;
    const channel = supabase.channel(channelName);

    for (const table of tableList) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          ...(options.filter ? { filter: options.filter } : {}),
        },
        (payload) => {
          onChangeRef.current({
            table,
            eventType: payload.eventType,
          });
        }
      );
    }

    channel.subscribe((state) => {
      if (state === "SUBSCRIBED") {
        setConnStatus("live");
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
        setConnStatus("reconnecting");
      } else if (state === "CLOSED") {
        setConnStatus("offline");
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [shouldConnect, userId, tablesKey, options.filter]);

  // Lightweight automatic polling fallback if Realtime is reconnecting or unavailable
  useEffect(() => {
    if (!shouldConnect || connStatus === "live") return;
    const primaryTable = tablesKey.split(",")[0] ?? "issues";
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        onChangeRef.current({ table: primaryTable, eventType: "POLL" });
      }
    }, fallbackMs);
    return () => window.clearInterval(timer);
  }, [shouldConnect, connStatus, fallbackMs, tablesKey]);

  return shouldConnect ? connStatus : "offline";
}
