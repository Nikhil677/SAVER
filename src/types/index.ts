export type UserRole = "user" | "admin";

export type MaterialCondition =
  | "Brand New"
  | "Unused Surplus"
  | "Slightly Used"
  | "Reusable";

export type ListingStatus = "active" | "reserved" | "sold" | "removed";

export type VerificationStatus =
  | "unverified"
  | "pending_review"
  | "verified"
  | "rejected";

export type TransactionStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled";

export type ReportStatus = "open" | "reviewed" | "resolved" | "dismissed";

export type NotificationType =
  | "message"
  | "listing_update"
  | "wishlist_alert"
  | "nearby_alert"
  | "system";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
  created_at: string;
}

export interface ListingImage {
  id: string;
  listing_id: string;
  image_url: string;
  display_order: number;
}

export interface Listing {
  id: string;
  seller_id: string;
  category_id: string;
  title: string;
  description: string;
  price: number;
  original_price: number | null;
  quantity: number;
  unit: string;
  condition: MaterialCondition;
  location: string;
  latitude: number | null;
  longitude: number | null;
  pickup_available: boolean;
  delivery_available: boolean;
  delivery_fee: number | null;
  pickup_instructions: string | null;
  invoice_url: string | null;
  status: ListingStatus;
  verification_status: VerificationStatus;
  estimated_weight_kg: number | null;
  created_at: string;
  updated_at: string;
  is_demo?: boolean;
  // Joined fields
  category?: Category;
  seller?: Pick<
    Profile,
    "id" | "full_name" | "avatar_url" | "location" | "created_at"
  > & {
    rating?: number;
    review_count?: number;
  };
  images?: ListingImage[];
  distance_km?: number | null;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  listing_id: string;
  created_at: string;
  listing?: Listing;
}

export interface Conversation {
  id: string;
  listing_id: string | null;
  buyer_id: string;
  seller_id: string;
  last_message_at: string;
  created_at: string;
  listing?: Pick<Listing, "id" | "title" | "price" | "status" | "images">;
  buyer?: Pick<Profile, "id" | "full_name" | "avatar_url">;
  seller?: Pick<Profile, "id" | "full_name" | "avatar_url">;
  last_message?: Message | null;
  unread_count?: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  agreed_price: number;
  quantity: number;
  status: TransactionStatus;
  completed_at: string | null;
  created_at: string;
  listing?: Pick<Listing, "id" | "title" | "unit" | "estimated_weight_kg">;
  buyer?: Pick<Profile, "id" | "full_name">;
  seller?: Pick<Profile, "id" | "full_name">;
}

export interface Review {
  id: string;
  transaction_id: string;
  listing_id: string | null;
  reviewer_id: string;
  seller_id: string;
  rating: number;
  comment: string;
  is_reported: boolean;
  created_at: string;
  reviewer?: Pick<Profile, "id" | "full_name" | "avatar_url">;
}

export interface Report {
  id: string;
  listing_id: string;
  reporter_id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  listing?: Pick<Listing, "id" | "title" | "status" | "seller_id">;
  reporter?: Pick<Profile, "id" | "full_name" | "email">;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  related_listing_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface UserPreferences {
  user_id: string;
  preferred_categories: string[];
  preferred_radius_km: number;
  nearby_alerts_enabled: boolean;
  wishlist_alerts_enabled: boolean;
  updated_at: string;
}

export interface UserLocationState {
  label: string;
  latitude: number | null;
  longitude: number | null;
  source: "geolocation" | "manual" | "unset";
}

export interface MarketplaceFilters {
  search?: string;
  categorySlug?: string;
  maxDistanceKm?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  condition?: MaterialCondition | "all";
  sortBy?: "recent" | "price_asc" | "price_desc" | "distance";
  userLat?: number | null;
  userLng?: number | null;
}

export interface ImpactMetrics {
  completedExchanges: number;
  materialsReusedUnits: number;
  estimatedWasteDivertedKg: number;
  estimatedBuyerSavings: number;
  estimatedSellerRecovered: number;
  isDemoData: boolean;
}
