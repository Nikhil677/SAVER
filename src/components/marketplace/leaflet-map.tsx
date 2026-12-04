"use client";

import dynamic from "next/dynamic";
import type { LeafletMapProps } from "./leaflet-map-inner";

const LeafletMapInner = dynamic(() => import("./leaflet-map-inner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] w-full items-center justify-center rounded-xl border border-border bg-muted text-sm text-muted-foreground">
      Loading OpenStreetMap view...
    </div>
  ),
});

export function LeafletMap(props: LeafletMapProps) {
  return <LeafletMapInner {...props} />;
}
