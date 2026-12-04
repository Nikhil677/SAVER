"use client";

import React, { useState } from "react";
import { Compass, Loader2, MapPin, X } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EMPTY_LOCATION_STATE, PRESET_LOCATIONS } from "@/lib/utils/geo";

export function LocationSelector({ compact = false }: { compact?: boolean }) {
  const { userLocation, setUserLocation, requestBrowserLocation } = useApp();
  const [detecting, setDetecting] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const handleDetect = async () => {
    setDetecting(true);
    setLocError(null);
    const res = await requestBrowserLocation();
    if (!res.ok && res.error) {
      setLocError(res.error);
    }
    setDetecting(false);
  };

  const handleManualSelect = (label: string) => {
    setLocError(null);
    if (label === "__clear__") {
      setUserLocation(EMPTY_LOCATION_STATE);
      return;
    }
    const found = PRESET_LOCATIONS.find((p) => p.label === label);
    if (found) {
      setUserLocation({
        label: found.label,
        latitude: found.latitude,
        longitude: found.longitude,
        source: "manual",
      });
    }
  };

  return (
    <div className="space-y-2">
      <div
        className={`flex flex-wrap items-center gap-2 ${
          compact ? "" : "rounded-xl border border-border bg-white p-3"
        }`}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleDetect}
          disabled={detecting}
          className="shrink-0"
        >
          {detecting ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          ) : (
            <Compass className="h-4 w-4 text-primary" />
          )}
          Use My Location
        </Button>

        <div className="min-w-[200px] flex-1">
          <Select
            value={
              userLocation.source === "manual" ? userLocation.label : undefined
            }
            onValueChange={handleManualSelect}
          >
            <SelectTrigger className="h-9">
              <div className="flex items-center gap-1.5 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                <SelectValue
                  placeholder={
                    userLocation.source === "geolocation"
                      ? userLocation.label
                      : "Select neighborhood manually"
                  }
                />
              </div>
            </SelectTrigger>
            <SelectContent>
              {PRESET_LOCATIONS.map((loc) => (
                <SelectItem key={loc.label} value={loc.label}>
                  {loc.label}
                </SelectItem>
              ))}
              {userLocation.source !== "unset" && (
                <SelectItem value="__clear__">
                  Clear location (browse all)
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>

        {userLocation.source !== "unset" && (
          <button
            type="button"
            onClick={() => setUserLocation(EMPTY_LOCATION_STATE)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Clear location"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {userLocation.source === "unset" && !locError && (
        <p className="text-xs text-muted-foreground">
          Location not set — distances cannot be calculated until you grant
          location permission or select a neighborhood.
        </p>
      )}

      {locError && (
        <p className="text-xs font-medium text-amber-700">{locError}</p>
      )}
    </div>
  );
}
