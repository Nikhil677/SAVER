"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  FileText,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { listingSchema, type ListingInput } from "@/lib/validations/schemas";
import { calculatePriceRecommendation } from "@/lib/utils/pricing";
import { PRESET_LOCATIONS } from "@/lib/utils/geo";
import { formatCurrency } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LeafletMap } from "@/components/marketplace/leaflet-map";

const UNITS = [
  "pieces",
  "bags",
  "tiles",
  "sheets",
  "pipes",
  "buckets",
  "bricks",
  "slabs",
  "boxes",
  "kg",
  "liters",
  "meters",
];

export function SellFormClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const {
    user,
    categories,
    listings,
    createListing,
    updateListing,
    requestBrowserLocation,
  } = useApp();

  const existingListing = useMemo(
    () => (editId ? listings.find((l) => l.id === editId) ?? null : null),
    [editId, listings]
  );

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>(
    existingListing?.images?.map((i) => i.image_url) ?? []
  );
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [detectingLoc, setDetectingLoc] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ListingInput>({
    resolver: zodResolver(listingSchema),
    defaultValues: {
      title: existingListing?.title ?? "",
      description: existingListing?.description ?? "",
      categoryId: existingListing?.category_id ?? categories[0]?.id ?? "",
      condition: existingListing?.condition ?? "Unused Surplus",
      price: existingListing?.price ?? 0,
      originalPrice: existingListing?.original_price ?? undefined,
      quantity: existingListing?.quantity ?? 1,
      unit: existingListing?.unit ?? "pieces",
      location: existingListing?.location ?? user?.location ?? "",
      latitude: existingListing?.latitude ?? user?.latitude ?? null,
      longitude: existingListing?.longitude ?? user?.longitude ?? null,
      deliveryMode: existingListing
        ? existingListing.pickup_available && existingListing.delivery_available
          ? "both"
          : existingListing.delivery_available
          ? "delivery_only"
          : "pickup_only"
        : "pickup_only",
      deliveryFee: existingListing?.delivery_fee ?? undefined,
      pickupInstructions: existingListing?.pickup_instructions ?? "",
      estimatedWeightKg: existingListing?.estimated_weight_kg ?? undefined,
    },
  });

  useEffect(() => {
    if (existingListing) {
      reset({
        title: existingListing.title,
        description: existingListing.description,
        categoryId: existingListing.category_id,
        condition: existingListing.condition,
        price: existingListing.price,
        originalPrice: existingListing.original_price ?? undefined,
        quantity: existingListing.quantity,
        unit: existingListing.unit,
        location: existingListing.location,
        latitude: existingListing.latitude,
        longitude: existingListing.longitude,
        deliveryMode:
          existingListing.pickup_available && existingListing.delivery_available
            ? "both"
            : existingListing.delivery_available
            ? "delivery_only"
            : "pickup_only",
        deliveryFee: existingListing.delivery_fee ?? undefined,
        pickupInstructions: existingListing.pickup_instructions ?? "",
        estimatedWeightKg: existingListing.estimated_weight_kg ?? undefined,
      });
      setImagePreviews(
        existingListing.images?.map((i) => i.image_url) ?? []
      );
    }
  }, [existingListing, reset]);

  const watchedOriginalPrice = watch("originalPrice");
  const watchedCondition = watch("condition");
  const watchedQuantity = watch("quantity");
  const watchedCategoryId = watch("categoryId");
  const watchedDeliveryMode = watch("deliveryMode");
  const watchedLat = watch("latitude");
  const watchedLng = watch("longitude");
  const watchedUnit = watch("unit");

  const priceRecommendation = useMemo(
    () =>
      calculatePriceRecommendation({
        originalPrice: watchedOriginalPrice ? Number(watchedOriginalPrice) : null,
        condition: watchedCondition || "Unused Surplus",
        quantity: Number(watchedQuantity) || 1,
        categoryId: watchedCategoryId,
        similarListings: listings.filter((l) => l.status === "active"),
      }),
    [
      watchedOriginalPrice,
      watchedCondition,
      watchedQuantity,
      watchedCategoryId,
      listings,
    ]
  );

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Sign in to Sell Surplus Materials</h1>
        <p className="text-sm text-muted-foreground">
          Create a free SAVER account or use Demo Quick Access to list your
          leftover building materials.
        </p>
        <div className="flex justify-center gap-3">
          <Button asChild>
            <Link href="/auth/login?next=/sell">Sign In</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/auth/register">Create Account</Link>
          </Button>
        </div>
      </div>
    );
  }

  const handleImagesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const combinedFiles = [...imageFiles, ...files].slice(0, 6);
    setImageFiles(combinedFiles);

    // Read previews as Data URLs so Demo Mode persists them cleanly across views
    files.slice(0, 6 - imagePreviews.length).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImagePreviews((prev) => [...prev, reader.result as string].slice(0, 6));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (idx: number) => {
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUseCurrentLocation = async () => {
    setDetectingLoc(true);
    const res = await requestBrowserLocation();
    if (res.ok && res.data) {
      setValue("latitude", res.data.latitude);
      setValue("longitude", res.data.longitude);
      if (!watch("location")) {
        setValue("location", "Current Neighborhood");
      }
    }
    setDetectingLoc(false);
  };

  const onSubmit = async (values: ListingInput) => {
    setSubmitError(null);

    if (!existingListing && imagePreviews.length === 0) {
      setSubmitError("Please upload at least 1 real photo of your material.");
      return;
    }

    const pickupAvailable =
      values.deliveryMode === "pickup_only" || values.deliveryMode === "both";
    const deliveryAvailable =
      values.deliveryMode === "delivery_only" || values.deliveryMode === "both";

    if (existingListing) {
      const res = await updateListing(existingListing.id, {
        title: values.title,
        description: values.description,
        category_id: values.categoryId,
        condition: values.condition,
        price: values.price,
        original_price: values.originalPrice ?? null,
        quantity: values.quantity,
        unit: values.unit,
        location: values.location,
        latitude: values.latitude,
        longitude: values.longitude,
        pickup_available: pickupAvailable,
        delivery_available: deliveryAvailable,
        delivery_fee: deliveryAvailable ? values.deliveryFee ?? null : null,
        pickup_instructions: values.pickupInstructions || null,
        estimated_weight_kg: values.estimatedWeightKg ?? null,
      });

      if (!res.ok) {
        setSubmitError(res.error || "Could not update listing.");
        return;
      }
      router.push(`/product/${existingListing.id}`);
      return;
    }

    const res = await createListing({
      title: values.title,
      description: values.description,
      categoryId: values.categoryId,
      condition: values.condition,
      price: values.price,
      originalPrice: values.originalPrice ?? null,
      quantity: values.quantity,
      unit: values.unit,
      location: values.location,
      latitude: values.latitude,
      longitude: values.longitude,
      pickupAvailable,
      deliveryAvailable,
      deliveryFee: deliveryAvailable ? values.deliveryFee ?? null : null,
      pickupInstructions: values.pickupInstructions || null,
      estimatedWeightKg: values.estimatedWeightKg ?? null,
      imageFiles,
      imagePreviewUrls: imagePreviews,
      invoiceFile,
    });

    if (!res.ok) {
      setSubmitError(res.error || "Could not publish listing.");
      return;
    }

    router.push(res.data ? `/product/${res.data.id}` : "/marketplace");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {existingListing
            ? "Edit Material Listing"
            : "List Surplus Construction Materials"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Provide accurate photos, quantity, and general neighborhood location
          so nearby buyers can find and reuse your materials.
        </p>
      </div>

      {submitError && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Section 1: Basic Material Details */}
        <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
          <h2 className="text-lg font-semibold">1. Material Details</h2>

          <div className="space-y-1.5">
            <Label htmlFor="title">Material Name *</Label>
            <Input
              id="title"
              placeholder="e.g. 20 Unused Matte Grey Porcelain Floor Tiles (2x2 ft)"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Category *</Label>
              <Select
                value={watchedCategoryId}
                onValueChange={(v) => setValue("categoryId", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.categoryId && (
                <p className="text-xs text-destructive">
                  {errors.categoryId.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Condition *</Label>
              <Select
                value={watchedCondition}
                onValueChange={(v) =>
                  setValue("condition", v as ListingInput["condition"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Brand New">Brand New (Unopened)</SelectItem>
                  <SelectItem value="Unused Surplus">
                    Unused Surplus (Leftover)
                  </SelectItem>
                  <SelectItem value="Slightly Used">Slightly Used</SelectItem>
                  <SelectItem value="Reusable">Reusable</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              placeholder="Include brand, dimensions, storage conditions, and any imperfections..."
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="quantity">Quantity *</Label>
              <Input
                id="quantity"
                type="number"
                step="any"
                min={0.1}
                {...register("quantity")}
              />
              {errors.quantity && (
                <p className="text-xs text-destructive">
                  {errors.quantity.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Unit of Measurement *</Label>
              <Select
                value={watchedUnit}
                onValueChange={(v) => setValue("unit", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="estimatedWeightKg">
                Est. Total Weight (kg, Optional)
              </Label>
              <Input
                id="estimatedWeightKg"
                type="number"
                min={0}
                placeholder="e.g. 120"
                {...register("estimatedWeightKg")}
              />
            </div>
          </div>
        </section>

        {/* Section 2: Pricing & Rule-Based Price Advisor */}
        <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
          <h2 className="text-lg font-semibold">
            2. Pricing &amp; Smart Resale Estimate
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="originalPrice">
                Original Purchase Price (₹, Optional)
              </Label>
              <Input
                id="originalPrice"
                type="number"
                min={0}
                placeholder="Total retail cost paid"
                {...register("originalPrice")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="price">Your Selling Price (₹) *</Label>
              <Input
                id="price"
                type="number"
                min={1}
                placeholder="Enter your asking price"
                {...register("price")}
              />
              {errors.price && (
                <p className="text-xs text-destructive">
                  {errors.price.message}
                </p>
              )}
            </div>
          </div>

          {priceRecommendation && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-emerald-950">
                    Suggested Price Range:{" "}
                    {formatCurrency(priceRecommendation.minPrice)} –{" "}
                    {formatCurrency(priceRecommendation.maxPrice)}
                  </span>
                </div>
                <Badge variant="outline" className="bg-white text-[11px]">
                  Estimate Only (Not Guaranteed)
                </Badge>
              </div>
              <p className="text-xs text-emerald-900/80">
                {priceRecommendation.basis}
              </p>
              <div className="pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setValue("price", priceRecommendation.recommendedPrice, {
                      shouldValidate: true,
                    })
                  }
                >
                  Use Recommended{" "}
                  {formatCurrency(priceRecommendation.recommendedPrice)}
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Section 3: Location & Map Pin */}
        <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              3. Neighborhood Location &amp; Coordinates
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleUseCurrentLocation}
              disabled={detectingLoc}
            >
              {detectingLoc ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Compass className="h-4 w-4 text-primary" />
              )}
              Use GPS Location
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="location">Area / Neighborhood *</Label>
              <Input
                id="location"
                placeholder="e.g. Koramangala 4th Block, Bengaluru"
                {...register("location")}
              />
              {errors.location && (
                <p className="text-xs text-destructive">
                  {errors.location.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Quick Area Preset</Label>
              <Select
                onValueChange={(label) => {
                  const found = PRESET_LOCATIONS.find((p) => p.label === label);
                  if (found) {
                    setValue("location", found.label, { shouldValidate: true });
                    setValue("latitude", found.latitude);
                    setValue("longitude", found.longitude);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Fill from preset neighborhood" />
                </SelectTrigger>
                <SelectContent>
                  {PRESET_LOCATIONS.map((loc) => (
                    <SelectItem key={loc.label} value={loc.label}>
                      {loc.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>
              Click on map to set approximate pickup pin (protects exact house
              address)
            </Label>
            <LeafletMap
              interactivePicker
              pickedLat={watchedLat}
              pickedLng={watchedLng}
              onPickCoords={(lat, lng) => {
                setValue("latitude", lat);
                setValue("longitude", lng);
              }}
              heightClass="h-[260px]"
            />
            {watchedLat != null && watchedLng != null && (
              <p className="text-xs text-muted-foreground">
                Selected coordinates: {watchedLat}, {watchedLng}
              </p>
            )}
          </div>
        </section>

        {/* Section 4: Pickup & Delivery */}
        <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
          <h2 className="text-lg font-semibold">4. Pickup &amp; Delivery</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Handoff Options</Label>
              <Select
                value={watchedDeliveryMode}
                onValueChange={(v) =>
                  setValue("deliveryMode", v as ListingInput["deliveryMode"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pickup_only">Buyer Pickup Only</SelectItem>
                  <SelectItem value="delivery_only">
                    Seller Delivery Only
                  </SelectItem>
                  <SelectItem value="both">
                    Both Pickup &amp; Local Delivery
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {watchedDeliveryMode !== "pickup_only" && (
              <div className="space-y-1.5">
                <Label htmlFor="deliveryFee">
                  Local Delivery Fee (₹, Optional)
                </Label>
                <Input
                  id="deliveryFee"
                  type="number"
                  min={0}
                  placeholder="0 for free local drop-off"
                  {...register("deliveryFee")}
                />
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pickupInstructions">
              Pickup / Loading Notes (Optional)
            </Label>
            <Textarea
              id="pickupInstructions"
              placeholder="e.g. Ground-floor garage access, evenings after 6 PM. Never share your full private address publicly."
              {...register("pickupInstructions")}
            />
          </div>
        </section>

        {/* Section 5: Photos & Optional Invoice */}
        {!existingListing && (
          <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
            <h2 className="text-lg font-semibold">
              5. Material Photos &amp; Verification Proof
            </h2>

            <div className="space-y-2">
              <Label>Product Photographs (Up to 6 images) *</Label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 px-6 py-8 text-center hover:border-primary/50 hover:bg-muted/50">
                <ImagePlus className="mb-2 h-7 w-7 text-primary" />
                <span className="text-sm font-medium text-foreground">
                  Click to select real material photos
                </span>
                <span className="mt-1 text-xs text-muted-foreground">
                  PNG, JPG, or WEBP showing actual surplus stock
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagesSelected}
                  className="hidden"
                />
              </label>

              {imagePreviews.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {imagePreviews.map((src, idx) => (
                    <div
                      key={`${src}-${idx}`}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-border"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`Upload preview ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white opacity-90 hover:bg-red-600"
                        aria-label="Remove image"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <Label htmlFor="invoice">
                Original Purchase Invoice / Bill (Optional)
              </Label>
              <div className="flex items-center gap-3">
                <Input
                  id="invoice"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(e) =>
                    setInvoiceFile(e.target.files?.[0] ?? null)
                  }
                />
              </div>
              {invoiceFile && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  <FileText className="h-3.5 w-3.5" />
                  Attached: {invoiceFile.name}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Uploading an invoice submits your listing for administrator
                verification review. Listings are never automatically marked as
                verified without moderator approval.
              </p>
            </div>
          </section>
        )}

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {existingListing ? "Save Changes" : "Publish Material Listing"}
          </Button>
        </div>
      </form>
    </div>
  );
}
