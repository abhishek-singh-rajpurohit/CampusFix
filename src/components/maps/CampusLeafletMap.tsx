"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getCampusDefaults } from "@/lib/supabase/config";
import { STATUS_STYLE_MAP } from "@/lib/utils/format";
import type { CampusLocation, IssueSummary } from "@/types/campusfix";

export interface CampusLeafletMapProps {
  issues?: IssueSummary[];
  buildings?: CampusLocation[];
  selectedPosition?: { lat: number; lng: number } | null;
  onSelectPosition?: (lat: number, lng: number) => void;
  focusPosition?: { lat: number; lng: number; zoom?: number } | null;
  heightClass?: string;
}

export default function CampusLeafletMap({
  issues = [],
  buildings = [],
  selectedPosition,
  onSelectPosition,
  focusPosition,
  heightClass = "h-[420px]",
}: CampusLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const selectionMarkerRef = useRef<L.CircleMarker | null>(null);
  const onSelectRef = useRef(onSelectPosition);

  useEffect(() => {
    onSelectRef.current = onSelectPosition;
  }, [onSelectPosition]);

  const defaults = getCampusDefaults();

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [defaults.lat, defaults.lng],
      zoom: 16,
      scrollWheelZoom: true,
    });

    L.tileLayer(defaults.tileUrl, {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (onSelectRef.current) {
        onSelectRef.current(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      selectionMarkerRef.current = null;
    };
  }, [defaults.lat, defaults.lng, defaults.tileUrl]);

  // Render campus building markers and issue markers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    buildings.forEach((b) => {
      const marker = L.circleMarker([b.latitude, b.longitude], {
        radius: 6,
        color: "#052E26",
        fillColor: "#FFFFFF",
        fillOpacity: 0.9,
        weight: 2,
      });
      marker.bindTooltip(b.building_name, { direction: "top" });
      marker.addTo(group);
    });

    issues.forEach((issue) => {
      if (issue.latitude === null || issue.longitude === null) return;
      const color = STATUS_STYLE_MAP[issue.status]?.dot || "#047857";
      const marker = L.circleMarker([issue.latitude, issue.longitude], {
        radius: 9,
        color: "#FFFFFF",
        fillColor: color,
        fillOpacity: 0.95,
        weight: 2.5,
      });

      const escapedTitle = issue.title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const escapedBuilding = issue.building_name.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      marker.bindPopup(
        `<div style="min-width:190px;font-family:sans-serif">
          <div style="font-size:11px;font-weight:700;color:#047857">${issue.reference_number}</div>
          <div style="font-size:13px;font-weight:700;margin-top:2px">${escapedTitle}</div>
          <div style="font-size:12px;color:#52615C;margin-top:2px">${escapedBuilding}</div>
          <div style="margin-top:6px">
            <a href="/issues/${issue.reference_number}" style="font-size:12px;font-weight:600;color:#047857;text-decoration:underline">
              View issue details →
            </a>
          </div>
        </div>`
      );
      marker.addTo(group);
    });
  }, [buildings, issues]);

  // Selected pin in Report Issue wizard
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (selectionMarkerRef.current) {
      selectionMarkerRef.current.remove();
      selectionMarkerRef.current = null;
    }

    if (selectedPosition) {
      const marker = L.circleMarker(
        [selectedPosition.lat, selectedPosition.lng],
        {
          radius: 10,
          color: "#FFFFFF",
          fillColor: "#047857",
          fillOpacity: 1,
          weight: 3,
        }
      ).addTo(map);
      selectionMarkerRef.current = marker;
    }
  }, [selectedPosition]);

  // Focus map when user searches or clicks Fit to Campus
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusPosition) return;
    map.setView([focusPosition.lat, focusPosition.lng], focusPosition.zoom ?? 16, {
      animate: false,
    });
  }, [focusPosition]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-[var(--border)] ${heightClass}`}
      aria-label="Interactive campus map"
    />
  );
}
