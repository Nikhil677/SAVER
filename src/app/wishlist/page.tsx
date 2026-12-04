"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/marketplace/listing-card";

export default function WishlistPage() {
  const { user, listings, wishlistIds } = useApp();

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <Heart className="mx-auto h-10 w-10 text-primary" />
        <h1 className="text-2xl font-bold">Sign in to view your Wishlist</h1>
        <p className="text-sm text-muted-foreground">
          Save construction surplus materials to compare prices and revisit them
          later.
        </p>
        <Button asChild>
          <Link href="/auth/login?next=/wishlist">Sign In</Link>
        </Button>
      </div>
    );
  }

  const savedListings = listings.filter((l) => wishlistIds.includes(l.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Saved Materials Wishlist
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {savedListings.length}{" "}
            {savedListings.length === 1 ? "material" : "materials"} saved for
            comparison and pickup planning.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/marketplace">Explore More Materials</Link>
        </Button>
      </div>

      {savedListings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-white p-14 text-center space-y-3">
          <Heart className="mx-auto h-9 w-9 text-muted-foreground" />
          <p className="text-base font-semibold">No saved materials yet</p>
          <p className="text-sm text-muted-foreground">
            Tap the heart icon on any listing card or product page to save it
            here.
          </p>
          <Button asChild className="mt-2">
            <Link href="/marketplace">Browse Marketplace</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
