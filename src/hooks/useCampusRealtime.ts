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

  const tablesKey = options.tables.join(",");
  const enabled = options.enabled ?? true;
  const shouldConnect = Boolean(configured && user && enabled && !lowDataMode);
  const fallbackMs = options.fallbackIntervalMs ?? 12000;

  useEffect(() => {
    if (!shouldConnect || !user) return;

    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    const channelName = `campusfix-${tablesKey}-${user.id.slice(0, 8)}`;
    const channel = supabase.channel(channelName);

    for (const table of options.tables) {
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
  }, [shouldConnect, user, tablesKey, options.filter, options.tables]);

  // Lightweight automatic polling fallback if Realtime is reconnecting or unavailable
  useEffect(() => {
    if (!shouldConnect || connStatus === "live") return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        onChangeRef.current({ table: options.tables[0] ?? "issues", eventType: "POLL" });
      }
    }, fallbackMs);
    return () => window.clearInterval(timer);
  }, [shouldConnect, connStatus, fallbackMs, options.tables]);

  return shouldConnect ? connStatus : "offline";
}
