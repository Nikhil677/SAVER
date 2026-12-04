"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Navigation,
  Package,
  ShieldCheck,
  Star,
  Truck,
  User,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeafletMap } from "@/components/marketplace/leaflet-map";
import {
  calculateSavingsPercent,
  formatCurrency,
  formatDate,
} from "@/lib/utils/format";
import { calculateHaversineKm, formatDistance } from "@/lib/utils/geo";
import type { Listing } from "@/types";

export function ProductDetailClient({
  listingId,
  serverListing,
}: {
  listingId: string;
  serverListing: Listing | null;
}) {
  const router = useRouter();
  const {
    user,
    listings,
    wishlistIds,
    reviews,
    transactions,
    userLocation,
    toggleWishlist,
    startOrGetConversation,
    submitReport,
    submitReview,
  } = useApp();

  // Prefer live client-hydrated listing so edits/demo additions show immediately
  const listing =
    listings.find((l) => l.id === listingId) ?? serverListing ?? null;

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [messagingLoading, setMessagingLoading] = useState(false);

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Misleading condition or photos");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSuccess, setReportSuccess] = useState(false);

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const sellerReviews = useMemo(() => {
    if (!listing) return [];
    return reviews.filter((r) => r.seller_id === listing.seller_id);
  }, [reviews, listing]);

  const avgSellerRating = useMemo(() => {
    if (sellerReviews.length === 0) return listing?.seller?.rating ?? null;
    const avg =
      sellerReviews.reduce((s, r) => s + r.rating, 0) / sellerReviews.length;
    return Math.round(avg * 10) / 10;
  }, [sellerReviews, listing]);

  const eligibleTransaction = useMemo(() => {
    if (!user || !listing) return null;
    return transactions.find(
      (t) =>
        t.buyer_id === user.id &&
        t.seller_id === listing.seller_id &&
        t.status === "completed" &&
        !reviews.some((r) => r.transaction_id === t.id)
    );
  }, [user, listing, transactions, reviews]);

  if (!listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Material Listing Not Found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This listing may have been removed or is unavailable.
        </p>
        <Button asChild className="mt-6">
          <Link href="/marketplace">Back to Marketplace</Link>
        </Button>
      </div>
    );
  }

  const images =
    listing.images && listing.images.length > 0
      ? listing.images.map((i) => i.image_url)
      : ["/images/materials/floor-tiles.jpg"];
  const activeImage = images[selectedImageIdx] ?? images[0];
  const isWishlisted = wishlistIds.includes(listing.id);
  const isOwner = user?.id === listing.seller_id;
  const savings = calculateSavingsPercent(
    listing.price,
    listing.original_price
  );

  const distanceKm = calculateHaversineKm(
    userLocation.latitude,
    userLocation.longitude,
    listing.latitude,
    listing.longitude
  );

  const handleMessageSeller = async () => {
    setActionError(null);
    if (!user) {
      router.push(`/auth/login?next=/product/${listing.id}`);
      return;
    }
    setMessagingLoading(true);
    const res = await startOrGetConversation(listing.id, listing.seller_id);
    setMessagingLoading(false);
    if (!res.ok) {
      setActionError(res.error || "Unable to open conversation.");
      return;
    }
    router.push(`/messages?conversation=${res.data}`);
  };

  const handleWishlist = async () => {
    setActionError(null);
    if (!user) {
      router.push(`/auth/login?next=/product/${listing.id}`);
      return;
    }
    const res = await toggleWishlist(listing.id);
    if (!res.ok) {
      setActionError(res.error || "Could not update wishlist.");
      return;
    }
    setActionNotice(
      res.data ? "Saved to your wishlist." : "Removed from your wishlist."
    );
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push(`/auth/login?next=/product/${listing.id}`);
      return;
    }
    const res = await submitReport({
      listingId: listing.id,
      reason: reportReason,
      details: reportDetails,
    });
    if (!res.ok) {
      setActionError(res.error || "Could not submit report.");
      return;
    }
    setReportSuccess(true);
    setReportDetails("");
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eligibleTransaction) return;
    setReviewMsg(null);
    const res = await submitReview({
      transactionId: eligibleTransaction.id,
      listingId: listing.id,
      sellerId: listing.seller_id,
      rating: reviewRating,
      comment: reviewComment,
    });
    if (!res.ok) {
      setReviewMsg(res.error || "Could not post review.");
      return;
    }
    setReviewComment("");
    setReviewMsg("Thank you! Your verified buyer review has been published.");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Marketplace
        </Link>
      </div>

      {actionError && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {actionError}
        </div>
      )}
      {actionNotice && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {actionNotice}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Images & Description */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
            <div className="relative aspect-[4/3] w-full bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeImage}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                {listing.is_demo && (
                  <Badge variant="warning">Sample Demo Listing</Badge>
                )}
                {listing.verification_status === "verified" && (
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Admin Verified
                  </Badge>
                )}
                {listing.verification_status === "pending_review" && (
                  <Badge variant="secondary">Invoice Pending Review</Badge>
                )}
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-t border-border p-3">
                {images.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                      selectedImageIdx === idx
                        ? "border-primary"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${listing.title} thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description & Specs */}
          <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Material Description
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {listing.description}
              </p>
            </div>

            <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <Package className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">
                    Available Quantity
                  </p>
                  <p className="text-sm font-semibold">
                    {listing.quantity} {listing.unit}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Condition</p>
                  <p className="text-sm font-semibold">{listing.condition}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Truck className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">
                    Pickup &amp; Delivery
                  </p>
                  <p className="text-sm font-semibold">
                    {listing.pickup_available && listing.delivery_available
                      ? "Pickup & Local Delivery"
                      : listing.delivery_available
                      ? "Delivery Available"
                      : "Buyer Pickup Only"}
                  </p>
                  {listing.delivery_available &&
                    listing.delivery_fee != null && (
                      <p className="text-xs text-muted-foreground">
                        Delivery fee: {formatCurrency(listing.delivery_fee)}
                      </p>
                    )}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Listed On</p>
                  <p className="text-sm font-semibold">
                    {formatDate(listing.created_at)}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
              <strong className="text-foreground">Privacy Protection:</strong>{" "}
              Exact pickup street address and instructions are kept private and
              coordinated directly with the seller via in-app chat.
            </div>
          </div>

          {/* Approximate Neighborhood Map */}
          {listing.latitude != null && listing.longitude != null && (
            <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Approximate Location</h2>
                <span className="text-xs text-muted-foreground">
                  {listing.location}
                </span>
              </div>
              <LeafletMap
                listings={[listing]}
                centerLat={listing.latitude}
                centerLng={listing.longitude}
                userLat={userLocation.latitude}
                userLng={userLocation.longitude}
                heightClass="h-[280px]"
              />
            </div>
          )}
        </div>

        {/* Right: Pricing, Seller Card, Actions & Reviews */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {listing.category?.name ?? "Surplus Material"}
              </Badge>
              <Badge
                variant={listing.status === "active" ? "success" : "muted"}
                className="capitalize"
              >
                {listing.status === "active" ? "Available" : listing.status}
              </Badge>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {listing.title}
            </h1>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-primary">
                {formatCurrency(listing.price)}
              </span>
              {listing.original_price && (
                <>
                  <span className="text-base text-muted-foreground line-through">
                    {formatCurrency(listing.original_price)}
                  </span>
                  {savings && (
                    <Badge variant="success">Save {savings}%</Badge>
                  )}
                </>
              )}
            </div>

            <div className="space-y-2 border-y border-border py-4 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                <span>{listing.location}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Navigation className="h-4 w-4 text-primary" />
                <span>{formatDistance(distanceKm)}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5">
              {isOwner ? (
                <div className="flex gap-2">
                  <Button asChild className="flex-1">
                    <Link href={`/sell?edit=${listing.id}`}>Edit Listing</Link>
                  </Button>
                  <Button variant="outline" asChild className="flex-1">
                    <Link href="/dashboard">Manage in Dashboard</Link>
                  </Button>
                </div>
              ) : (
                <>
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleMessageSeller}
                    disabled={messagingLoading}
                  >
                    <MessageSquare className="h-4 w-4" />
                    Contact / Message Seller
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleWishlist}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        isWishlisted ? "fill-red-500 text-red-500" : ""
                      }`}
                    />
                    {isWishlisted ? "Saved in Wishlist" : "Add to Wishlist"}
                  </Button>
                </>
              )}
            </div>

            {/* Report Listing */}
            {!isOwner && (
              <div className="pt-1 text-center">
                <Dialog open={reportOpen} onOpenChange={setReportOpen}>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report suspicious or inaccurate listing
                    </button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Report Material Listing</DialogTitle>
                      <DialogDescription>
                        Help keep SAVER trustworthy. Reports are reviewed by our
                        moderation team.
                      </DialogDescription>
                    </DialogHeader>

                    {reportSuccess ? (
                      <div className="py-4 text-center space-y-3">
                        <CheckCircle2 className="mx-auto h-9 w-9 text-primary" />
                        <p className="text-sm font-medium">
                          Report submitted for review. Thank you!
                        </p>
                        <Button
                          onClick={() => {
                            setReportOpen(false);
                            setReportSuccess(false);
                          }}
                        >
                          Close
                        </Button>
                      </div>
                    ) : (
                      <form onSubmit={handleReportSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                          <Label>Reason</Label>
                          <Select
                            value={reportReason}
                            onValueChange={setReportReason}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Misleading condition or photos">
                                Misleading condition or photos
                              </SelectItem>
                              <SelectItem value="Suspected counterfeit or unsafe material">
                                Suspected counterfeit or unsafe material
                              </SelectItem>
                              <SelectItem value="Wrong category or spam">
                                Wrong category or spam
                              </SelectItem>
                              <SelectItem value="Unresponsive or suspicious pricing">
                                Unresponsive or suspicious pricing
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label>Additional Details (Optional)</Label>
                          <Textarea
                            value={reportDetails}
                            onChange={(e) => setReportDetails(e.target.value)}
                            placeholder="Share any helpful context for reviewers..."
                          />
                        </div>

                        <DialogFooter>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setReportOpen(false)}
                          >
                            Cancel
                          </Button>
                          <Button type="submit" variant="destructive">
                            Submit Report
                          </Button>
                        </DialogFooter>
                      </form>
                    )}
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </div>

          {/* Seller Card & Reviews */}
          <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-primary">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    {listing.seller?.full_name ?? "Verified Member"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {listing.seller?.location ?? listing.location}
                  </p>
                </div>
              </div>

              <div className="text-right">
                {avgSellerRating ? (
                  <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {avgSellerRating.toFixed(1)} ({sellerReviews.length})
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    No reviews yet
                  </span>
                )}
              </div>
            </div>

            {eligibleTransaction && (
              <form
                onSubmit={handleReviewSubmit}
                className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
              >
                <p className="text-xs font-semibold text-emerald-900">
                  You completed an exchange with this seller — leave a review:
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= reviewRating
                            ? "fill-amber-500 text-amber-500"
                            : "text-neutral-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <Textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share feedback on material quality and communication..."
                  required
                  minLength={5}
                />
                {reviewMsg && (
                  <p className="text-xs font-medium text-primary">
                    {reviewMsg}
                  </p>
                )}
                <Button type="submit" size="sm">
                  Submit Review
                </Button>
              </form>
            )}

            <div className="space-y-3 border-t border-border pt-4">
              <h3 className="text-sm font-semibold">
                Seller Reviews ({sellerReviews.length})
              </h3>
              {sellerReviews.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Only buyers with a completed transaction can submit reviews.
                </p>
              ) : (
                <div className="space-y-3">
                  {sellerReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-lg border border-border bg-muted/30 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground">
                          {rev.reviewer?.full_name ?? "Verified Buyer"}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="text-muted-foreground">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
