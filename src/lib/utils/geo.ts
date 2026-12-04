import type { UserLocationState } from "@/types";

export interface PresetLocation {
  label: string;
  city: string;
  latitude: number;
  longitude: number;
}

export const PRESET_LOCATIONS: PresetLocation[] = [
  {
    label: "Indiranagar, Bengaluru",
    city: "Bengaluru",
    latitude: 12.9784,
    longitude: 77.6408,
  },
  {
    label: "Koramangala, Bengaluru",
    city: "Bengaluru",
    latitude: 12.9352,
    longitude: 77.6245,
  },
  {
    label: "HSR Layout, Bengaluru",
    city: "Bengaluru",
    latitude: 12.9121,
    longitude: 77.6446,
  },
  {
    label: "Whitefield, Bengaluru",
    city: "Bengaluru",
    latitude: 12.9698,
    longitude: 77.75,
  },
  {
    label: "Jayanagar, Bengaluru",
    city: "Bengaluru",
    latitude: 12.9308,
    longitude: 77.5838,
  },
  {
    label: "Malleshwaram, Bengaluru",
    city: "Bengaluru",
    latitude: 13.0031,
    longitude: 77.5643,
  },
  {
    label: "Hebbal, Bengaluru",
    city: "Bengaluru",
    latitude: 13.0358,
    longitude: 77.597,
  },
  {
    label: "Electronic City, Bengaluru",
    city: "Bengaluru",
    latitude: 12.8452,
    longitude: 77.6602,
  },
];

export const DISTANCE_RADIUS_OPTIONS = [1, 3, 5, 10, 20] as const;

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle distance in kilometers using the Haversine formula.
 * Returns null if either coordinate pair is missing.
 */
export function calculateHaversineKm(
  lat1: number | null | undefined,
  lon1: number | null | undefined,
  lat2: number | null | undefined,
  lon2: number | null | undefined
): number | null {
  if (
    lat1 === null ||
    lat1 === undefined ||
    lon1 === null ||
    lon1 === undefined ||
    lat2 === null ||
    lat2 === undefined ||
    lon2 === null ||
    lon2 === undefined
  ) {
    return null;
  }

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = EARTH_RADIUS_KM * c;

  return Math.round(distance * 10) / 10;
}

export function formatDistance(distanceKm: number | null | undefined): string {
  if (distanceKm === null || distanceKm === undefined) {
    return "Distance unavailable";
  }
  if (distanceKm < 0.3) {
    return "Less than 0.3 km away";
  }
  return `~${distanceKm.toFixed(1)} km away`;
}

export const EMPTY_LOCATION_STATE: UserLocationState = {
  label: "",
  latitude: null,
  longitude: null,
  source: "unset",
};
