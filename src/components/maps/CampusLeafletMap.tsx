"use client";

import React, { useEffect, useRef, useState } from "react";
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
  const [zoomLevel, setZoomLevel] = useState(16);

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
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    map.on("zoomend", () => {
      setZoomLevel(map.getZoom());
    });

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

  // Render campus building markers and clustered/individual issue markers
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;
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

    const withCoords = issues.filter(
      (i) => i.latitude !== null && i.longitude !== null
    );

    // Spatial grid clustering when zoomed out (< 18) and multiple issues overlap
    if (zoomLevel < 18 && withCoords.length > 1) {
      const gridSize = zoomLevel <= 15 ? 0.0018 : 0.0007;
      const clusters = new Map<string, IssueSummary[]>();

      for (const issue of withCoords) {
        const latKey = Math.round((issue.latitude as number) / gridSize);
        const lngKey = Math.round((issue.longitude as number) / gridSize);
        const key = `${latKey}:${lngKey}`;
        const bucket = clusters.get(key) ?? [];
        bucket.push(issue);
        clusters.set(key, bucket);
      }

      clusters.forEach((bucket) => {
        if (bucket.length === 1) {
          renderSingleIssueMarker(bucket[0], group);
          return;
        }
        const avgLat =
          bucket.reduce((sum, i) => sum + (i.latitude as number), 0) / bucket.length;
        const avgLng =
          bucket.reduce((sum, i) => sum + (i.longitude as number), 0) / bucket.length;

        const icon = L.divIcon({
          className: "campusfix-cluster-icon",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#047857;color:#fff;font-weight:700;font-size:13px;border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.25);">${bucket.length}</div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        const clusterMarker = L.marker([avgLat, avgLng], { icon });
        clusterMarker.bindTooltip(`${bucket.length} reported issues in this area`);
        clusterMarker.on("click", () => {
          map.setView([avgLat, avgLng], Math.min(18, zoomLevel + 2));
        });
        clusterMarker.addTo(group);
      });
      return;
    }

    withCoords.forEach((issue) => renderSingleIssueMarker(issue, group));
  }, [buildings, issues, zoomLevel]);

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

function renderSingleIssueMarker(issue: IssueSummary, group: L.LayerGroup) {
  const color = STATUS_STYLE_MAP[issue.status]?.dot || "#047857";
  const marker = L.circleMarker(
    [issue.latitude as number, issue.longitude as number],
    {
      radius: 9,
      color: "#FFFFFF",
      fillColor: color,
      fillOpacity: 0.95,
      weight: 2.5,
    }
  );

  const escapedTitle = issue.title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escapedBuilding = issue.building_name
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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
}
