"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  LayoutGrid,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListingCard } from "@/components/marketplace/listing-card";
import { LocationSelector } from "@/components/marketplace/location-selector";
import { LeafletMap } from "@/components/marketplace/leaflet-map";
import {
  calculateHaversineKm,
  DISTANCE_RADIUS_OPTIONS,
} from "@/lib/utils/geo";
import type { MaterialCondition } from "@/types";

const CONDITIONS: MaterialCondition[] = [
  "Brand New",
  "Unused Surplus",
  "Slightly Used",
  "Reusable",
];

export function MarketplaceClient() {
  const searchParams = useSearchParams();
  const { categories, listings, userLocation, backendError } = useApp();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [categorySlug, setCategorySlug] = useState(
    searchParams.get("category") ?? "all"
  );
  const [maxDistanceKm, setMaxDistanceKm] = useState<string>("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [condition, setCondition] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("recent");
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const hasUserLocation =
    userLocation.latitude !== null && userLocation.longitude !== null;

  const filteredListings = useMemo(() => {
    const query = search.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;
    const radius = maxDistanceKm !== "all" ? Number(maxDistanceKm) : null;

    const withDistance = listings
      .filter((l) => l.status !== "removed")
      .map((l) => ({
        ...l,
        distance_km: hasUserLocation
          ? calculateHaversineKm(
              userLocation.latitude,
              userLocation.longitude,
              l.latitude,
              l.longitude
            )
          : null,
      }));

    const filtered = withDistance.filter((l) => {
      if (query) {
        const haystack =
          `${l.title} ${l.description} ${l.location} ${l.category?.name ?? ""}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      if (categorySlug !== "all" && l.category?.slug !== categorySlug) {
        return false;
      }

      if (condition !== "all" && l.condition !== condition) {
        return false;
      }

      if (minP !== null && !Number.isNaN(minP) && l.price < minP) {
        return false;
      }

      if (maxP !== null && !Number.isNaN(maxP) && l.price > maxP) {
        return false;
      }

      if (radius !== null) {
        if (!hasUserLocation || l.distance_km === null) return false;
        if (l.distance_km > radius) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      if (sortBy === "distance") {
        if (a.distance_km === null && b.distance_km === null) return 0;
        if (a.distance_km === null) return 1;
        if (b.distance_km === null) return -1;
        return a.distance_km - b.distance_km;
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

    return filtered;
  }, [
    listings,
    search,
    categorySlug,
    condition,
    minPrice,
    maxPrice,
    maxDistanceKm,
    sortBy,
    hasUserLocation,
    userLocation.latitude,
    userLocation.longitude,
  ]);

  const resetFilters = () => {
    setSearch("");
    setCategorySlug("all");
    setMaxDistanceKm("all");
    setMinPrice("");
    setMaxPrice("");
    setCondition("all");
    setSortBy("recent");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {backendError && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <strong>Database Connection Error:</strong> {backendError}
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Explore Surplus Construction Materials
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare prices, inspect condition tiers, and discover local surplus
            near you.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setShowMobileFilters((s) => !s)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
          <div className="inline-flex rounded-lg border border-border bg-muted p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === "grid"
                  ? "bg-white text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === "map"
                  ? "bg-white text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map &amp; List
            </button>
          </div>
        </div>
      </div>

      {/* Location Selector */}
      <div className="mb-6">
        <LocationSelector />
      </div>

      {/* Search & Sort Bar */}
      <div className="mb-6 grid gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-7">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by material name, keyword, or neighborhood..."
            className="pl-9"
          />
        </div>
        <div className="sm:col-span-3">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger>
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recently Listed</SelectItem>
              <SelectItem value="price_asc">Price: Low to High</SelectItem>
              <SelectItem value="price_desc">Price: High to Low</SelectItem>
              <SelectItem value="distance" disabled={!hasUserLocation}>
                Nearest First {!hasUserLocation ? "(Set location)" : ""}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={resetFilters}
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Filter Sidebar */}
        <aside
          className={`space-y-5 rounded-xl border border-border bg-card p-5 lg:col-span-3 lg:block lg:self-start ${
            showMobileFilters ? "block" : "hidden"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Filters
            </h2>
            <Badge variant="secondary">
              {filteredListings.length} results
            </Badge>
          </div>

          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={categorySlug} onValueChange={setCategorySlug}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.slug}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Distance Radius</Label>
            <Select
              value={maxDistanceKm}
              onValueChange={setMaxDistanceKm}
              disabled={!hasUserLocation}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    hasUserLocation ? "Any distance" : "Set location first"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any distance</SelectItem>
                {DISTANCE_RADIUS_OPTIONS.map((km) => (
                  <SelectItem key={km} value={String(km)}>
                    Within {km} KM
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!hasUserLocation && (
              <p className="text-[11px] text-amber-700">
                Select or detect your location above to filter by distance.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Condition</Label>
            <Select value={condition} onValueChange={setCondition}>
              <SelectTrigger>
                <SelectValue placeholder="Any condition" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Conditions</SelectItem>
                {CONDITIONS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Price Range (₹)</Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                min={0}
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
              <Input
                type="number"
                min={0}
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
          </div>
        </aside>

        {/* Results + Optional Map */}
        <div className="space-y-6 lg:col-span-9">
          {viewMode === "map" && (
            <div className="space-y-2">
              <LeafletMap
                listings={filteredListings}
                userLat={userLocation.latitude}
                userLng={userLocation.longitude}
                radiusKm={
                  maxDistanceKm !== "all" ? Number(maxDistanceKm) : null
                }
                heightClass="h-[380px]"
              />
              <p className="text-xs text-muted-foreground">
                Green pins show approximate material neighborhoods (exact street
                addresses are protected). Click any pin to preview and open the
                listing.
              </p>
            </div>
          )}

          {filteredListings.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-white px-6 py-16 text-center">
              <p className="text-base font-semibold text-foreground">
                No matching surplus materials found
              </p>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Try broadening your distance radius, clearing price bounds, or
                searching another material category.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={resetFilters}
              >
                Clear All Filters
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
