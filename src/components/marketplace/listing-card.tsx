"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Heart,
  MapPin,
  Navigation,
  Star,
  Truck,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import {
  calculateSavingsPercent,
  formatCurrency,
} from "@/lib/utils/format";
import { calculateHaversineKm, formatDistance } from "@/lib/utils/geo";
import type { Listing, MaterialCondition } from "@/types";

function getConditionVariant(condition: MaterialCondition) {
  switch (condition) {
    case "Brand New":
      return "success";
    case "Unused Surplus":
      return "secondary";
    case "Slightly Used":
      return "warning";
    case "Reusable":
      return "muted";
  }
}

export function ListingCard({ listing }: { listing: Listing }) {
  const { userLocation, wishlistIds, toggleWishlist } = useApp();
  const isWishlisted = wishlistIds.includes(listing.id);

  const computedDistance =
    listing.distance_km !== undefined
      ? listing.distance_km
      : calculateHaversineKm(
          userLocation.latitude,
          userLocation.longitude,
          listing.latitude,
          listing.longitude
        );

  const savings = calculateSavingsPercent(
    listing.price,
    listing.original_price
  );
  const coverImage =
    listing.images && listing.images.length > 0
      ? listing.images[0].image_url
      : "/images/materials/floor-tiles.jpg";

  const handleWishlistClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(listing.id);
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/product/${listing.id}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-muted"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImage}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Top badges */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {listing.is_demo && (
            <Badge variant="warning" className="shadow-sm">
              Demo Sample
            </Badge>
          )}
          {listing.verification_status === "verified" && (
            <Badge variant="success" className="gap-1 shadow-sm">
              <CheckCircle2 className="h-3 w-3" />
              Verified
            </Badge>
          )}
          {savings && (
            <Badge className="bg-primary text-white shadow-sm">
              {savings}% OFF
            </Badge>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={handleWishlistClick}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-foreground shadow-sm transition-colors hover:bg-white"
        >
          <Heart
            className={`h-4 w-4 ${
              isWishlisted ? "fill-red-500 text-red-500" : "text-neutral-600"
            }`}
          />
        </button>

        {/* Status overlay */}
        {listing.status !== "active" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-foreground">
              {listing.status}
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-primary">
            {listing.category?.name ?? "Construction"}
          </span>
          <Badge variant={getConditionVariant(listing.condition)}>
            {listing.condition}
          </Badge>
        </div>

        <Link
          href={`/product/${listing.id}`}
          className="mb-2 line-clamp-2 text-base font-semibold text-foreground transition-colors group-hover:text-primary"
        >
          {listing.title}
        </Link>

        <div className="mb-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-foreground">
            {formatCurrency(listing.price)}
          </span>
          {listing.original_price && (
            <span className="text-xs text-muted-foreground line-through">
              {formatCurrency(listing.original_price)}
            </span>
          )}
          <span className="ml-auto text-xs font-medium text-muted-foreground">
            Qty: {listing.quantity} {listing.unit}
          </span>
        </div>

        <div className="mt-auto space-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">{listing.location}</span>
            </span>
            <Badge
              variant={listing.status === "active" ? "success" : "muted"}
              className="shrink-0 capitalize"
            >
              {listing.status === "active" ? "Available" : listing.status}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1">
              <Navigation className="h-3 w-3 text-neutral-500" />
              {formatDistance(computedDistance)}
            </span>
            {listing.delivery_available && (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <Truck className="h-3 w-3" />
                Delivery
              </span>
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="truncate font-medium text-foreground">
              {listing.seller?.full_name ?? "Local Seller"}
            </span>
            {listing.seller?.rating ? (
              <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                {listing.seller.rating.toFixed(1)}
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground">
                New seller
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
