"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeIndianRupee,
  CheckCircle2,
  Leaf,
  MapPin,
  Recycle,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Truck,
  Users,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/marketplace/category-icon";
import { ListingCard } from "@/components/marketplace/listing-card";
import { LocationSelector } from "@/components/marketplace/location-selector";
import { formatCurrency } from "@/lib/utils/format";
import type { ImpactMetrics } from "@/types";

export function HomeClient({ impact }: { impact: ImpactMetrics }) {
  const router = useRouter();
  const { categories, listings, userLocation } = useApp();
  const [searchQuery, setSearchQuery] = useState("");

  const activeListings = listings
    .filter((l) => l.status === "active")
    .slice(0, 6);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    router.push(`/marketplace${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-emerald-50/70 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="success" className="mb-4 px-3 py-1 text-xs">
              <Leaf className="mr-1.5 h-3.5 w-3.5" />
              Don&apos;t Waste It. Reuse It. Save Money.
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Give Surplus Materials a{" "}
              <span className="text-primary">Second Life.</span>
            </h1>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Buy and sell leftover tiles, cement, plywood, pipes, paint, and
              electrical supplies right in your neighborhood. Recover costs from
              completed builds and cut construction waste.
            </p>

            {/* Search + Location Box */}
            <div className="mt-8 rounded-2xl border border-border bg-white p-4 shadow-md text-left">
              <form
                onSubmit={handleHeroSearch}
                className="flex flex-col gap-3 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tiles, cement bags, plywood, PVC pipes, paint..."
                    className="h-11 pl-9"
                  />
                </div>
                <Button type="submit" size="lg" className="h-11 px-6">
                  Search Materials
                </Button>
              </form>

              <div className="mt-3 border-t border-border pt-3">
                <LocationSelector compact />
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/marketplace">
                  Explore Materials
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/sell">Sell Your Materials</Link>
              </Button>
            </div>

            {userLocation.source !== "unset" && (
              <p className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                <MapPin className="h-3.5 w-3.5" />
                Showing distances relative to {userLocation.label}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section id="categories" className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Browse by Material Category
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Discover quality surplus supplies organized across core building trades.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            View all listings <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {categories.map((cat) => {
            const count = listings.filter(
              (l) => l.category_id === cat.id && l.status === "active"
            ).length;
            return (
              <Link
                key={cat.id}
                href={`/marketplace?category=${cat.slug}`}
                className="group flex flex-col items-start rounded-xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                  <CategoryIcon iconName={cat.icon} className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  {cat.name}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {count} {count === 1 ? "listing" : "listings"}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recently Listed Materials */}
      <section className="border-y border-border bg-muted/40 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Recently Listed Materials
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Fresh surplus materials posted by local homeowners and contractors.
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/marketplace">Explore Full Marketplace</Link>
            </Button>
          </div>

          {activeListings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-white p-10 text-center text-sm text-muted-foreground">
              No active listings available right now. Be the first to post
              surplus materials!
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {activeListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            How SAVER Works
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Three straightforward steps to turn leftover building supplies into
            savings for your local community.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "List Your Surplus Materials",
              desc: "Snap real photos, enter quantity and condition, get a suggested resale price range, and set your pickup or delivery terms.",
              icon: Sparkles,
            },
            {
              step: "02",
              title: "Connect with Nearby Buyers",
              desc: "Buyers discover materials within 1–20 km using OpenStreetMap and message you directly via secure in-app chat.",
              icon: Users,
            },
            {
              step: "03",
              title: "Sell, Reuse, and Save Money",
              desc: "Complete the local handoff, earn money back on unused stock, keep usable materials out of landfills, and build trust with reviews.",
              icon: Recycle,
            },
          ].map((item) => (
            <div
              key={item.step}
              className="relative rounded-2xl border border-border bg-card p-6 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="text-2xl font-extrabold text-muted-foreground/30">
                  {item.step}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Why SAVER */}
      <section className="border-t border-border bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Why Builders &amp; Homeowners Choose SAVER
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Designed specifically for the realities of residential builds,
              renovations, and local trade supplies.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "25%–50% Lower Cost",
                desc: "Compare surplus rates against retail prices and source genuine leftover materials affordably.",
                icon: TrendingDown,
              },
              {
                title: "Location-First Discovery",
                desc: "Filter within 1 to 20 km so heavy items like bricks, cement, and granite stay local.",
                icon: MapPin,
              },
              {
                title: "Trusted Verification",
                desc: "Real material photos, optional purchase invoices, seller ratings, and community reporting.",
                icon: ShieldCheck,
              },
              {
                title: "Flexible Pickup & Delivery",
                desc: "Choose direct site pickup or seller-arranged local delivery without complex shipping.",
                icon: Truck,
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-xl border border-border bg-muted/30 p-5"
              >
                <feat.icon className="mb-3 h-6 w-6 text-primary" />
                <h3 className="font-semibold text-foreground">{feat.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Environmental Impact Section */}
      <section className="border-t border-border bg-emerald-950 py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge
                variant="outline"
                className="mb-3 border-emerald-700 bg-emerald-900/60 text-emerald-200"
              >
                {impact.isDemoData
                  ? "Illustrative Demo Platform Statistics"
                  : "Live Verified Platform Statistics"}
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Measurable Reuse &amp; Economic Impact
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-emerald-200/80">
                {impact.isDemoData
                  ? "These sample metrics illustrate how completed surplus exchanges track material reuse and buyer savings once connected to live transactions."
                  : "Calculated strictly from completed material exchanges recorded on SAVER."}
              </p>
            </div>
            <Button
              variant="secondary"
              asChild
              className="shrink-0 bg-white text-emerald-950 hover:bg-emerald-50"
            >
              <Link href="/sell">Start Reusing Today</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-emerald-800/80 bg-emerald-900/40 p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Completed Exchanges
              </div>
              <p className="mt-2 text-3xl font-extrabold">
                {impact.completedExchanges.toLocaleString("en-IN")}
              </p>
              <p className="mt-1 text-xs text-emerald-200/75">
                {impact.isDemoData ? "Sample demo exchanges" : "Recorded transactions"}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-800/80 bg-emerald-900/40 p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-300">
                <Recycle className="h-4 w-4" />
                Est. Waste Diverted
              </div>
              <p className="mt-2 text-3xl font-extrabold">
                {impact.estimatedWasteDivertedKg.toLocaleString("en-IN")} kg
              </p>
              <p className="mt-1 text-xs text-emerald-200/75">
                {impact.isDemoData
                  ? "Demo estimated material mass"
                  : "From completed listing weights"}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-800/80 bg-emerald-900/40 p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-300">
                <BadgeIndianRupee className="h-4 w-4" />
                Est. Buyer Savings
              </div>
              <p className="mt-2 text-3xl font-extrabold">
                {formatCurrency(impact.estimatedBuyerSavings)}
              </p>
              <p className="mt-1 text-xs text-emerald-200/75">
                Compared to original retail prices
              </p>
            </div>

            <div className="rounded-xl border border-emerald-800/80 bg-emerald-900/40 p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-300">
                <Leaf className="h-4 w-4" />
                Seller Value Recovered
              </div>
              <p className="mt-2 text-3xl font-extrabold">
                {formatCurrency(impact.estimatedSellerRecovered)}
              </p>
              <p className="mt-1 text-xs text-emerald-200/75">
                Returned to local builders &amp; owners
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
