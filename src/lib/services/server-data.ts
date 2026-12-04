import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_CATEGORIES,
  DEMO_IMPACT_METRICS,
  DEMO_LISTINGS,
  DEMO_PROFILES,
  DEMO_REVIEWS,
  DEMO_TRANSACTIONS,
} from "@/lib/demo/data";
import type {
  Category,
  ImpactMetrics,
  Listing,
  Profile,
  Review,
  Transaction,
} from "@/types";

export interface ServerDataResult<T> {
  data: T;
  error: string | null;
  isDemoMode: boolean;
}

function enrichDemoListings(): Listing[] {
  const categoryMap = new Map(DEMO_CATEGORIES.map((c) => [c.id, c]));
  const profileMap = new Map(DEMO_PROFILES.map((p) => [p.id, p]));

  return DEMO_LISTINGS.map((listing) => {
    const seller = profileMap.get(listing.seller_id);
    const sellerReviews = DEMO_REVIEWS.filter(
      (r) => r.seller_id === listing.seller_id
    );
    const avgRating =
      sellerReviews.length > 0
        ? sellerReviews.reduce((s, r) => s + r.rating, 0) / sellerReviews.length
        : undefined;

    return {
      ...listing,
      category: categoryMap.get(listing.category_id),
      seller: seller
        ? {
            id: seller.id,
            full_name: seller.full_name,
            avatar_url: seller.avatar_url,
            location: seller.location,
            created_at: seller.created_at,
            rating: avgRating,
            review_count: sellerReviews.length,
          }
        : undefined,
    };
  });
}

export async function getCategoriesServer(): Promise<ServerDataResult<Category[]>> {
  if (!isSupabaseConfigured()) {
    return { data: DEMO_CATEGORIES, error: null, isDemoMode: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      return { data: [], error: error.message, isDemoMode: false };
    }
    return { data: (data ?? []) as Category[], error: null, isDemoMode: false };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : "Failed to load categories.",
      isDemoMode: false,
    };
  }
}

export async function getPublicListingsServer(): Promise<
  ServerDataResult<Listing[]>
> {
  if (!isSupabaseConfigured()) {
    return { data: enrichDemoListings(), error: null, isDemoMode: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("listings")
      .select(
        `
        *,
        category:categories(*),
        seller:profiles(id, full_name, avatar_url, location, created_at),
        images:listing_images(id, listing_id, image_url, display_order)
      `
      )
      .in("status", ["active", "reserved", "sold"])
      .order("created_at", { ascending: false });

    if (error) {
      return { data: [], error: error.message, isDemoMode: false };
    }

    const { data: reviews } = await supabase
      .from("reviews")
      .select("seller_id, rating");

    const ratingsBySeller = new Map<string, { sum: number; count: number }>();
    for (const r of reviews ?? []) {
      const current = ratingsBySeller.get(r.seller_id) ?? { sum: 0, count: 0 };
      current.sum += r.rating;
      current.count += 1;
      ratingsBySeller.set(r.seller_id, current);
    }

    const formatted: Listing[] = (data ?? []).map((row: Record<string, unknown>) => {
      const seller = row.seller as Profile | undefined;
      const stats = seller ? ratingsBySeller.get(seller.id) : undefined;
      const images = Array.isArray(row.images)
        ? [...row.images].sort(
            (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
          )
        : [];
      return {
        ...(row as unknown as Listing),
        price: Number(row.price),
        original_price: row.original_price ? Number(row.original_price) : null,
        quantity: Number(row.quantity),
        delivery_fee: row.delivery_fee ? Number(row.delivery_fee) : null,
        estimated_weight_kg: row.estimated_weight_kg
          ? Number(row.estimated_weight_kg)
          : null,
        images,
        seller: seller
          ? {
              ...seller,
              rating: stats ? Math.round((stats.sum / stats.count) * 10) / 10 : undefined,
              review_count: stats?.count ?? 0,
            }
          : undefined,
      };
    });

    return { data: formatted, error: null, isDemoMode: false };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : "Failed to fetch listings.",
      isDemoMode: false,
    };
  }
}

export async function getListingByIdServer(
  id: string
): Promise<ServerDataResult<Listing | null>> {
  if (!isSupabaseConfigured()) {
    const found = enrichDemoListings().find((l) => l.id === id) ?? null;
    return { data: found, error: null, isDemoMode: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("listings")
      .select(
        `
        *,
        category:categories(*),
        seller:profiles(id, full_name, avatar_url, location, created_at),
        images:listing_images(id, listing_id, image_url, display_order)
      `
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return { data: null, error: error.message, isDemoMode: false };
    }
    if (!data) {
      return { data: null, error: null, isDemoMode: false };
    }

    const { data: sellerReviews } = await supabase
      .from("reviews")
      .select("rating")
      .eq("seller_id", data.seller_id);

    const reviewCount = sellerReviews?.length ?? 0;
    const avgRating =
      reviewCount > 0
        ? Math.round(
            (sellerReviews!.reduce((s, r) => s + r.rating, 0) / reviewCount) * 10
          ) / 10
        : undefined;

    const listing: Listing = {
      ...(data as unknown as Listing),
      price: Number(data.price),
      original_price: data.original_price ? Number(data.original_price) : null,
      quantity: Number(data.quantity),
      delivery_fee: data.delivery_fee ? Number(data.delivery_fee) : null,
      estimated_weight_kg: data.estimated_weight_kg
        ? Number(data.estimated_weight_kg)
        : null,
      images: Array.isArray(data.images)
        ? [...data.images].sort(
            (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
          )
        : [],
      seller: data.seller
        ? {
            ...data.seller,
            rating: avgRating,
            review_count: reviewCount,
          }
        : undefined,
    };

    return { data: listing, error: null, isDemoMode: false };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to load product.",
      isDemoMode: false,
    };
  }
}

export async function getSellerReviewsServer(
  sellerId: string
): Promise<ServerDataResult<Review[]>> {
  if (!isSupabaseConfigured()) {
    const profileMap = new Map(DEMO_PROFILES.map((p) => [p.id, p]));
    const reviews = DEMO_REVIEWS.filter((r) => r.seller_id === sellerId).map(
      (r) => {
        const rev = profileMap.get(r.reviewer_id);
        return {
          ...r,
          reviewer: rev
            ? { id: rev.id, full_name: rev.full_name, avatar_url: rev.avatar_url }
            : undefined,
        };
      }
    );
    return { data: reviews, error: null, isDemoMode: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("reviews")
      .select(
        `
        *,
        reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url)
      `
      )
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false });

    if (error) {
      return { data: [], error: error.message, isDemoMode: false };
    }
    return { data: (data ?? []) as Review[], error: null, isDemoMode: false };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : "Failed to load reviews.",
      isDemoMode: false,
    };
  }
}

export async function getPlatformImpactServer(): Promise<
  ServerDataResult<ImpactMetrics>
> {
  if (!isSupabaseConfigured()) {
    return { data: DEMO_IMPACT_METRICS, error: null, isDemoMode: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("transactions")
      .select(
        `
        id, agreed_price, quantity, status,
        listing:listings(original_price, estimated_weight_kg)
      `
      )
      .eq("status", "completed");

    if (error) {
      return {
        data: {
          completedExchanges: 0,
          materialsReusedUnits: 0,
          estimatedWasteDivertedKg: 0,
          estimatedBuyerSavings: 0,
          estimatedSellerRecovered: 0,
          isDemoData: false,
        },
        error: error.message,
        isDemoMode: false,
      };
    }

    const rows = (data ?? []) as unknown as (Transaction & {
      listing?: { original_price: number | null; estimated_weight_kg: number | null } | null;
    })[];

    let materialsReusedUnits = 0;
    let estimatedWasteDivertedKg = 0;
    let estimatedBuyerSavings = 0;
    let estimatedSellerRecovered = 0;

    for (const tx of rows) {
      const qty = Number(tx.quantity) || 0;
      const agreed = Number(tx.agreed_price) || 0;
      materialsReusedUnits += qty;
      estimatedSellerRecovered += agreed;
      if (tx.listing?.estimated_weight_kg) {
        estimatedWasteDivertedKg += Number(tx.listing.estimated_weight_kg);
      }
      if (tx.listing?.original_price && Number(tx.listing.original_price) > agreed) {
        estimatedBuyerSavings += Number(tx.listing.original_price) - agreed;
      }
    }

    return {
      data: {
        completedExchanges: rows.length,
        materialsReusedUnits,
        estimatedWasteDivertedKg: Math.round(estimatedWasteDivertedKg),
        estimatedBuyerSavings: Math.round(estimatedBuyerSavings),
        estimatedSellerRecovered: Math.round(estimatedSellerRecovered),
        isDemoData: false,
      },
      error: null,
      isDemoMode: false,
    };
  } catch (err) {
    return {
      data: {
        completedExchanges: 0,
        materialsReusedUnits: 0,
        estimatedWasteDivertedKg: 0,
        estimatedBuyerSavings: 0,
        estimatedSellerRecovered: 0,
        isDemoData: false,
      },
      error: err instanceof Error ? err.message : "Failed to load impact metrics.",
      isDemoMode: false,
    };
  }
}

export async function getCurrentUserProfileServer(): Promise<
  ServerDataResult<Profile | null>
> {
  if (!isSupabaseConfigured()) {
    return { data: null, error: null, isDemoMode: true };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { data: null, error: null, isDemoMode: false };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      return { data: null, error: profileError.message, isDemoMode: false };
    }

    return { data: profile as Profile | null, error: null, isDemoMode: false };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to verify user session.",
      isDemoMode: false,
    };
  }
}

export { DEMO_TRANSACTIONS };
