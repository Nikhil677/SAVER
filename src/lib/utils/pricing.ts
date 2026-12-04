import type { Listing, MaterialCondition } from "@/types";

export interface PriceRecommendationInput {
  originalPrice?: number | null;
  condition: MaterialCondition;
  quantity: number;
  categoryId?: string;
  similarListings?: Pick<Listing, "price" | "quantity" | "category_id" | "condition">[];
}

export interface PriceRecommendationResult {
  minPrice: number;
  recommendedPrice: number;
  maxPrice: number;
  basis: string;
  similarCount: number;
}

const CONDITION_MULTIPLIERS: Record<
  MaterialCondition,
  { min: number; mid: number; max: number }
> = {
  "Brand New": { min: 0.72, mid: 0.82, max: 0.9 },
  "Unused Surplus": { min: 0.58, mid: 0.68, max: 0.78 },
  "Slightly Used": { min: 0.4, mid: 0.5, max: 0.62 },
  Reusable: { min: 0.25, mid: 0.35, max: 0.46 },
};

/**
 * Rule-based price recommendation engine for surplus construction materials.
 * Clearly labeled as an advisory estimate, never a guaranteed market price.
 */
export function calculatePriceRecommendation(
  input: PriceRecommendationInput
): PriceRecommendationResult | null {
  const { originalPrice, condition, quantity, categoryId, similarListings = [] } =
    input;

  const mult = CONDITION_MULTIPLIERS[condition] ?? CONDITION_MULTIPLIERS["Unused Surplus"];
  // Slight bulk discount factor for larger surplus lots
  const bulkFactor = quantity >= 25 ? 0.92 : quantity >= 10 ? 0.96 : 1;

  const matchingCategoryListings = categoryId
    ? similarListings.filter((l) => l.category_id === categoryId && l.price > 0)
    : similarListings.filter((l) => l.price > 0);

  const avgSimilarPrice =
    matchingCategoryListings.length > 0
      ? matchingCategoryListings.reduce((sum, item) => sum + item.price, 0) /
        matchingCategoryListings.length
      : null;

  if (originalPrice && originalPrice > 0) {
    let minPrice = originalPrice * mult.min * bulkFactor;
    let recommendedPrice = originalPrice * mult.mid * bulkFactor;
    let maxPrice = originalPrice * mult.max * bulkFactor;

    if (avgSimilarPrice !== null) {
      // Blend 75% original-price depreciation model with 25% local comparable median/mean
      recommendedPrice = recommendedPrice * 0.75 + avgSimilarPrice * 0.25;
      minPrice = Math.min(minPrice, recommendedPrice * 0.85);
      maxPrice = Math.max(maxPrice, recommendedPrice * 1.15);
    }

    return {
      minPrice: Math.max(10, Math.round(minPrice / 10) * 10),
      recommendedPrice: Math.max(10, Math.round(recommendedPrice / 10) * 10),
      maxPrice: Math.max(10, Math.round(maxPrice / 10) * 10),
      basis:
        avgSimilarPrice !== null
          ? `Based on ${condition.toLowerCase()} depreciation, lot quantity (${quantity}), and ${matchingCategoryListings.length} comparable active listings.`
          : `Based on standard ${condition.toLowerCase()} resale depreciation and lot quantity (${quantity}).`,
      similarCount: matchingCategoryListings.length,
    };
  }

  if (avgSimilarPrice !== null) {
    const recommendedPrice = avgSimilarPrice * (mult.mid / 0.68) * bulkFactor;
    return {
      minPrice: Math.max(10, Math.round((recommendedPrice * 0.8) / 10) * 10),
      recommendedPrice: Math.max(10, Math.round(recommendedPrice / 10) * 10),
      maxPrice: Math.max(10, Math.round((recommendedPrice * 1.2) / 10) * 10),
      basis: `Estimated from ${matchingCategoryListings.length} similar listings in this category adjusted for ${condition.toLowerCase()} condition.`,
      similarCount: matchingCategoryListings.length,
    };
  }

  return null;
}
