"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import type { Listing } from "@/types";
import { formatCurrency } from "@/lib/utils/format";

export interface LeafletMapProps {
  listings?: Listing[];
  centerLat?: number;
  centerLng?: number;
  userLat?: number | null;
  userLng?: number | null;
  radiusKm?: number | null;
  heightClass?: string;
  interactivePicker?: boolean;
  pickedLat?: number | null;
  pickedLng?: number | null;
  onPickCoords?: (lat: number, lng: number) => void;
}

const DEFAULT_LAT = 12.956;
const DEFAULT_LNG = 77.63;

export default function LeafletMapInner({
  listings = [],
  centerLat,
  centerLng,
  userLat,
  userLng,
  radiusKm,
  heightClass = "h-[400px]",
  interactivePicker = false,
  pickedLat,
  pickedLng,
  onPickCoords,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = pickedLat ?? userLat ?? centerLat ?? DEFAULT_LAT;
    const initialLng = pickedLng ?? userLng ?? centerLng ?? DEFAULT_LNG;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !interactivePicker || !onPickCoords) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      onPickCoords(
        Math.round(e.latlng.lat * 10000) / 10000,
        Math.round(e.latlng.lng * 10000) / 10000
      );
    };
    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [interactivePicker, onPickCoords]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // User location marker & radius ring
    if (userLat != null && userLng != null) {
      const userMarker = L.circleMarker([userLat, userLng], {
        radius: 9,
        fillColor: "#2563eb",
        color: "#ffffff",
        weight: 2.5,
        fillOpacity: 0.95,
      }).bindPopup("<strong>Your Selected Location</strong>");
      userMarker.addTo(group);

      if (radiusKm && radiusKm > 0) {
        L.circle([userLat, userLng], {
          radius: radiusKm * 1000,
          color: "#15803d",
          fillColor: "#16a34a",
          fillOpacity: 0.08,
          weight: 1.5,
          dashArray: "5 5",
        }).addTo(group);
      }
    }

    // Picked coordinate marker (for /sell or profile picker)
    if (interactivePicker && pickedLat != null && pickedLng != null) {
      L.circleMarker([pickedLat, pickedLng], {
        radius: 10,
        fillColor: "#15803d",
        color: "#ffffff",
        weight: 3,
        fillOpacity: 1,
      })
        .bindPopup("Selected Listing Area")
        .addTo(group);
      map.setView([pickedLat, pickedLng], map.getZoom());
    }

    // Listing pins
    const validListings = listings.filter(
      (l) => l.latitude != null && l.longitude != null
    );
    validListings.forEach((l) => {
      const marker = L.circleMarker([l.latitude!, l.longitude!], {
        radius: 8,
        fillColor: l.status === "active" ? "#15803d" : "#6b7280",
        color: "#ffffff",
        weight: 2,
        fillOpacity: 0.95,
      });

      const popupHtml = `
        <div style="min-width:190px;font-family:sans-serif;">
          <div style="font-size:11px;color:#15803d;font-weight:600;">${
            l.category?.name ?? "Material"
          } · ${l.condition}</div>
          <div style="font-weight:700;font-size:13px;margin:2px 0 4px;">${l.title}</div>
          <div style="font-weight:700;font-size:14px;color:#111827;">${formatCurrency(
            l.price
          )} <span style="font-weight:400;font-size:11px;color:#6b7280;">(${
        l.quantity
      } ${l.unit})</span></div>
          <div style="font-size:11px;color:#4b5563;margin:3px 0 6px;">${
            l.location
          }</div>
          <a href="/product/${
            l.id
          }" style="display:inline-block;padding:4px 10px;background:#15803d;color:#fff;border-radius:6px;text-decoration:none;font-size:11px;font-weight:600;">View Material</a>
        </div>
      `;
      marker.bindPopup(popupHtml);
      marker.addTo(group);
    });

    if (
      !interactivePicker &&
      userLat != null &&
      userLng != null
    ) {
      map.setView([userLat, userLng], radiusKm && radiusKm <= 3 ? 13 : 12);
    } else if (
      !interactivePicker &&
      centerLat != null &&
      centerLng != null
    ) {
      map.setView([centerLat, centerLng], 13);
    }
  }, [
    listings,
    userLat,
    userLng,
    radiusKm,
    centerLat,
    centerLng,
    interactivePicker,
    pickedLat,
    pickedLng,
  ]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-xl border border-border bg-muted ${heightClass}`}
    />
  );
}
