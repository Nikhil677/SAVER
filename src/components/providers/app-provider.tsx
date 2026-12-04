"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";
import {
  DEMO_CATEGORIES,
  DEMO_CONVERSATIONS,
  DEMO_LISTINGS,
  DEMO_MESSAGES,
  DEMO_NOTIFICATIONS,
  DEMO_PREFERENCES,
  DEMO_PROFILES,
  DEMO_REPORTS,
  DEMO_REVIEWS,
  DEMO_TRANSACTIONS,
} from "@/lib/demo/data";
import { EMPTY_LOCATION_STATE, calculateHaversineKm } from "@/lib/utils/geo";
import type {
  Category,
  Conversation,
  Listing,
  ListingStatus,
  Message,
  Notification,
  Profile,
  Report,
  ReportStatus,
  Review,
  Transaction,
  UserLocationState,
  UserPreferences,
  VerificationStatus,
} from "@/types";

interface DemoPersistedState {
  currentUserId: string | null;
  profiles: Profile[];
  categories: Category[];
  listings: Listing[];
  wishlistIds: string[];
  conversations: Conversation[];
  messages: Message[];
  notifications: Notification[];
  reviews: Review[];
  transactions: Transaction[];
  reports: Report[];
  preferences: UserPreferences;
}

const DEMO_STORAGE_KEY = "saver_demo_state_v1";
const LOCATION_STORAGE_KEY = "saver_user_location_v1";

function buildInitialDemoState(): DemoPersistedState {
  return {
    currentUserId: null,
    profiles: DEMO_PROFILES,
    categories: DEMO_CATEGORIES,
    listings: DEMO_LISTINGS,
    wishlistIds: ["demo-listing-2", "demo-listing-5"],
    conversations: DEMO_CONVERSATIONS,
    messages: DEMO_MESSAGES,
    notifications: DEMO_NOTIFICATIONS,
    reviews: DEMO_REVIEWS,
    transactions: DEMO_TRANSACTIONS,
    reports: DEMO_REPORTS,
    preferences: DEMO_PREFERENCES,
  };
}

interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface CreateListingPayload {
  title: string;
  description: string;
  categoryId: string;
  condition: Listing["condition"];
  price: number;
  originalPrice?: number | null;
  quantity: number;
  unit: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
  deliveryFee?: number | null;
  pickupInstructions?: string | null;
  estimatedWeightKg?: number | null;
  imageFiles: File[];
  imagePreviewUrls?: string[];
  invoiceFile?: File | null;
}

interface AppContextValue {
  isSupabaseMode: boolean;
  isLoading: boolean;
  backendError: string | null;
  user: Profile | null;
  categories: Category[];
  listings: Listing[];
  wishlistIds: string[];
  conversations: Conversation[];
  messages: Message[];
  notifications: Notification[];
  reviews: Review[];
  transactions: Transaction[];
  reports: Report[];
  profiles: Profile[];
  preferences: UserPreferences;
  userLocation: UserLocationState;
  setUserLocation: (loc: UserLocationState) => void;
  requestBrowserLocation: () => Promise<ActionResult<UserLocationState>>;
  refreshAll: () => Promise<void>;
  // Auth
  loginWithEmail: (email: string, password: string) => Promise<ActionResult>;
  registerUser: (input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    location?: string;
  }) => Promise<ActionResult<{ needsEmailConfirmation?: boolean }>>;
  loginDemoUser: (role: "user" | "admin") => void;
  logout: () => Promise<void>;
  // Listings
  createListing: (payload: CreateListingPayload) => Promise<ActionResult<Listing>>;
  updateListing: (
    listingId: string,
    updates: Partial<Listing>
  ) => Promise<ActionResult>;
  deleteListing: (listingId: string) => Promise<ActionResult>;
  // Wishlist
  toggleWishlist: (listingId: string) => Promise<ActionResult<boolean>>;
  // Chat
  startOrGetConversation: (
    listingId: string,
    sellerId: string
  ) => Promise<ActionResult<string>>;
  sendMessage: (
    conversationId: string,
    content: string
  ) => Promise<ActionResult>;
  markConversationRead: (conversationId: string) => Promise<void>;
  // Transactions & Reviews
  recordCompletedExchange: (
    listingId: string,
    buyerId: string,
    agreedPrice: number,
    quantity: number
  ) => Promise<ActionResult<Transaction>>;
  submitReview: (input: {
    transactionId: string;
    listingId: string | null;
    sellerId: string;
    rating: number;
    comment: string;
  }) => Promise<ActionResult>;
  // Reports
  submitReport: (input: {
    listingId: string;
    reason: string;
    details?: string;
  }) => Promise<ActionResult>;
  // Profile & Preferences & Notifications
  updateProfile: (updates: {
    fullName: string;
    phone?: string;
    location?: string;
    latitude?: number | null;
    longitude?: number | null;
    avatarFile?: File | null;
  }) => Promise<ActionResult>;
  updatePreferences: (
    updates: Partial<UserPreferences>
  ) => Promise<ActionResult>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  // Admin
  adminUpdateListing: (
    listingId: string,
    updates: {
      status?: ListingStatus;
      verification_status?: VerificationStatus;
    }
  ) => Promise<ActionResult>;
  adminUpdateReport: (
    reportId: string,
    status: ReportStatus,
    adminNotes?: string
  ) => Promise<ActionResult>;
  adminCreateCategory: (input: {
    name: string;
    slug: string;
    description?: string;
    icon?: string;
  }) => Promise<ActionResult>;
  adminDeleteCategory: (categoryId: string) => Promise<ActionResult>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  isSupabaseMode,
  initialCategories,
  initialListings,
  initialUser,
}: {
  children: React.ReactNode;
  isSupabaseMode: boolean;
  initialCategories: Category[];
  initialListings: Listing[];
  initialUser: Profile | null;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [demoState, setDemoState] = useState<DemoPersistedState>(() =>
    buildInitialDemoState()
  );
  const [demoHydrated, setDemoHydrated] = useState(false);

  // Supabase-mode client state
  const [supaUser, setSupaUser] = useState<Profile | null>(initialUser);
  const [supaCategories, setSupaCategories] =
    useState<Category[]>(initialCategories);
  const [supaListings, setSupaListings] = useState<Listing[]>(initialListings);
  const [supaWishlistIds, setSupaWishlistIds] = useState<string[]>([]);
  const [supaConversations, setSupaConversations] = useState<Conversation[]>(
    []
  );
  const [supaMessages, setSupaMessages] = useState<Message[]>([]);
  const [supaNotifications, setSupaNotifications] = useState<Notification[]>(
    []
  );
  const [supaReviews, setSupaReviews] = useState<Review[]>([]);
  const [supaTransactions, setSupaTransactions] = useState<Transaction[]>([]);
  const [supaReports, setSupaReports] = useState<Report[]>([]);
  const [supaProfiles, setSupaProfiles] = useState<Profile[]>([]);
  const [supaPreferences, setSupaPreferences] = useState<UserPreferences>(
    DEMO_PREFERENCES
  );

  const [userLocation, setUserLocationState] =
    useState<UserLocationState>(EMPTY_LOCATION_STATE);

  // Hydrate location from localStorage
  useEffect(() => {
    try {
      const savedLoc = localStorage.getItem(LOCATION_STORAGE_KEY);
      if (savedLoc) {
        const parsed = JSON.parse(savedLoc) as UserLocationState;
        if (parsed && typeof parsed.source === "string") {
          setUserLocationState(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setUserLocation = useCallback((loc: UserLocationState) => {
    setUserLocationState(loc);
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
    } catch {
      // ignore storage errors
    }
  }, []);

  const requestBrowserLocation = useCallback(async (): Promise<
    ActionResult<UserLocationState>
  > => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      return {
        ok: false,
        error: "Browser geolocation is not supported on this device.",
      };
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next: UserLocationState = {
            label: "Current Location (GPS)",
            latitude: Math.round(pos.coords.latitude * 10000) / 10000,
            longitude: Math.round(pos.coords.longitude * 10000) / 10000,
            source: "geolocation",
          };
          setUserLocation(next);
          resolve({ ok: true, data: next });
        },
        (err) => {
          resolve({
            ok: false,
            error:
              err.code === err.PERMISSION_DENIED
                ? "Location permission denied. Please choose a neighborhood manually."
                : "Unable to detect location. Please select a neighborhood manually.",
          });
        },
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });
  }, [setUserLocation]);

  // Hydrate Demo Mode state from localStorage
  useEffect(() => {
    if (isSupabaseMode) return;
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoPersistedState;
        if (parsed && Array.isArray(parsed.listings)) {
          setDemoState(parsed);
        }
      }
    } catch {
      // ignore corrupted local storage
    } finally {
      setDemoHydrated(true);
    }
  }, [isSupabaseMode]);

  useEffect(() => {
    if (isSupabaseMode || !demoHydrated) return;
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState));
    } catch {
      // ignore quota errors
    }
  }, [demoState, demoHydrated, isSupabaseMode]);

  // Load authenticated user data when in Supabase mode
  const refreshAll = useCallback(async () => {
    if (!isSupabaseMode) return;
    setIsLoading(true);
    setBackendError(null);
    try {
      const supabase = createClient();

      const [catRes, listRes, revRes, authRes] = await Promise.all([
        supabase
          .from("categories")
          .select("*")
          .order("sort_order", { ascending: true }),
        supabase
          .from("listings")
          .select(
            `*, category:categories(*), seller:profiles(id, full_name, avatar_url, location, created_at), images:listing_images(id, listing_id, image_url, display_order)`
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("reviews")
          .select(
            "*, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url)"
          )
          .order("created_at", { ascending: false }),
        supabase.auth.getUser(),
      ]);

      if (catRes.error) throw new Error(catRes.error.message);
      if (listRes.error) throw new Error(listRes.error.message);

      setSupaCategories((catRes.data ?? []) as Category[]);
      const reviewsData = (revRes.data ?? []) as Review[];
      setSupaReviews(reviewsData);

      const ratingsMap = new Map<string, { sum: number; count: number }>();
      for (const r of reviewsData) {
        const cur = ratingsMap.get(r.seller_id) ?? { sum: 0, count: 0 };
        cur.sum += r.rating;
        cur.count += 1;
        ratingsMap.set(r.seller_id, cur);
      }

      const formattedListings: Listing[] = (listRes.data ?? []).map(
        (row: Record<string, unknown>) => {
          const seller = row.seller as Profile | undefined;
          const stats = seller ? ratingsMap.get(seller.id) : undefined;
          const images = Array.isArray(row.images)
            ? [...row.images].sort(
                (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
              )
            : [];
          return {
            ...(row as unknown as Listing),
            price: Number(row.price),
            original_price: row.original_price
              ? Number(row.original_price)
              : null,
            quantity: Number(row.quantity),
            delivery_fee: row.delivery_fee ? Number(row.delivery_fee) : null,
            estimated_weight_kg: row.estimated_weight_kg
              ? Number(row.estimated_weight_kg)
              : null,
            images,
            seller: seller
              ? {
                  ...seller,
                  rating: stats
                    ? Math.round((stats.sum / stats.count) * 10) / 10
                    : undefined,
                  review_count: stats?.count ?? 0,
                }
              : undefined,
          };
        }
      );
      setSupaListings(formattedListings);

      const authUser = authRes.data.user;
      if (!authUser) {
        setSupaUser(null);
        setSupaWishlistIds([]);
        setSupaConversations([]);
        setSupaMessages([]);
        setSupaNotifications([]);
        setSupaTransactions([]);
        setSupaReports([]);
        return;
      }

      const { data: profile, error: profErr } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUser.id)
        .maybeSingle();

      if (profErr) throw new Error(profErr.message);
      setSupaUser((profile as Profile) ?? null);

      const [
        wishRes,
        convRes,
        notifRes,
        txRes,
        prefRes,
        repRes,
      ] = await Promise.all([
        supabase
          .from("wishlists")
          .select("listing_id")
          .eq("user_id", authUser.id),
        supabase
          .from("conversations")
          .select(
            `*, listing:listings(id, title, price, status), buyer:profiles!conversations_buyer_id_fkey(id, full_name, avatar_url), seller:profiles!conversations_seller_id_fkey(id, full_name, avatar_url)`
          )
          .or(`buyer_id.eq.${authUser.id},seller_id.eq.${authUser.id}`)
          .order("last_message_at", { ascending: false }),
        supabase
          .from("notifications")
          .select("*")
          .eq("user_id", authUser.id)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("transactions")
          .select(
            `*, listing:listings(id, title, unit, estimated_weight_kg), buyer:profiles!transactions_buyer_id_fkey(id, full_name), seller:profiles!transactions_seller_id_fkey(id, full_name)`
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("user_preferences")
          .select("*")
          .eq("user_id", authUser.id)
          .maybeSingle(),
        supabase
          .from("reports")
          .select(
            `*, listing:listings(id, title, status, seller_id), reporter:profiles!reports_reporter_id_fkey(id, full_name, email)`
          )
          .order("created_at", { ascending: false }),
      ]);

      setSupaWishlistIds((wishRes.data ?? []).map((w) => w.listing_id));
      const convs = (convRes.data ?? []) as Conversation[];
      setSupaConversations(convs);

      if (convs.length > 0) {
        const { data: msgs } = await supabase
          .from("messages")
          .select("*")
          .in(
            "conversation_id",
            convs.map((c) => c.id)
          )
          .order("created_at", { ascending: true });
        setSupaMessages((msgs ?? []) as Message[]);
      } else {
        setSupaMessages([]);
      }

      setSupaNotifications((notifRes.data ?? []) as Notification[]);
      setSupaTransactions((txRes.data ?? []) as Transaction[]);
      if (prefRes.data) {
        setSupaPreferences(prefRes.data as UserPreferences);
      }
      setSupaReports((repRes.data ?? []) as Report[]);

      if (profile?.role === "admin") {
        const { data: allProfiles } = await supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false });
        setSupaProfiles((allProfiles ?? []) as Profile[]);
      }
    } catch (err) {
      setBackendError(
        err instanceof Error
          ? err.message
          : "Unable to communicate with Supabase backend."
      );
    } finally {
      setIsLoading(false);
    }
  }, [isSupabaseMode]);

  useEffect(() => {
    if (!isSupabaseMode) return;
    refreshAll();
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      refreshAll();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [isSupabaseMode, refreshAll]);

  // Realtime subscriptions for messages and notifications in Supabase mode
  useEffect(() => {
    if (!isSupabaseMode || !supaUser) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`saver-user-${supaUser.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const newMsg = payload.new as Message;
          setSupaMessages((prev) =>
            prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${supaUser.id}`,
        },
        (payload) => {
          const notif = payload.new as Notification;
          setSupaNotifications((prev) => [notif, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isSupabaseMode, supaUser]);

  // Enrich demo listings dynamically with seller, category, and ratings
  const enrichedDemoListings = useMemo(() => {
    const catMap = new Map(demoState.categories.map((c) => [c.id, c]));
    const profMap = new Map(demoState.profiles.map((p) => [p.id, p]));
    return demoState.listings.map((l) => {
      const seller = profMap.get(l.seller_id);
      const sellerRevs = demoState.reviews.filter(
        (r) => r.seller_id === l.seller_id
      );
      const avg =
        sellerRevs.length > 0
          ? Math.round(
              (sellerRevs.reduce((s, r) => s + r.rating, 0) /
                sellerRevs.length) *
                10
            ) / 10
          : undefined;
      return {
        ...l,
        category: catMap.get(l.category_id),
        seller: seller
          ? {
              id: seller.id,
              full_name: seller.full_name,
              avatar_url: seller.avatar_url,
              location: seller.location,
              created_at: seller.created_at,
              rating: avg,
              review_count: sellerRevs.length,
            }
          : undefined,
      };
    });
  }, [demoState.categories, demoState.listings, demoState.profiles, demoState.reviews]);

  const enrichedDemoConversations = useMemo(() => {
    const profMap = new Map(demoState.profiles.map((p) => [p.id, p]));
    const listMap = new Map(enrichedDemoListings.map((l) => [l.id, l]));
    return demoState.conversations
      .map((c) => {
        const convMsgs = demoState.messages.filter(
          (m) => m.conversation_id === c.id
        );
        const lastMsg = convMsgs[convMsgs.length - 1] ?? null;
        const unreadCount = convMsgs.filter(
          (m) => !m.is_read && m.sender_id !== demoState.currentUserId
        ).length;
        return {
          ...c,
          listing: c.listing_id ? listMap.get(c.listing_id) : undefined,
          buyer: profMap.get(c.buyer_id),
          seller: profMap.get(c.seller_id),
          last_message: lastMsg,
          unread_count: unreadCount,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.last_message_at).getTime() -
          new Date(a.last_message_at).getTime()
      );
  }, [
    demoState.conversations,
    demoState.messages,
    demoState.profiles,
    demoState.currentUserId,
    enrichedDemoListings,
  ]);

  const activeUser = useMemo(() => {
    if (isSupabaseMode) return supaUser;
    if (!demoState.currentUserId) return null;
    return (
      demoState.profiles.find((p) => p.id === demoState.currentUserId) ?? null
    );
  }, [isSupabaseMode, supaUser, demoState.currentUserId, demoState.profiles]);

  // --------------------------------------------------------------------------
  // AUTH ACTIONS
  // --------------------------------------------------------------------------
  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      if (!isSupabaseMode) {
        const normalized = email.trim().toLowerCase();
        const found = demoState.profiles.find(
          (p) => p.email.toLowerCase() === normalized
        );
        if (!found) {
          return {
            ok: false,
            error:
              "No demo account found for that email. Use one of the quick Demo Sign-In buttons or register a new demo account.",
          };
        }
        setDemoState((prev) => ({ ...prev, currentUserId: found.id }));
        return { ok: true };
      }

      try {
        const supabase = createClient();
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Login failed.",
        };
      }
    },
    [isSupabaseMode, demoState.profiles, refreshAll]
  );

  const registerUser = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      phone?: string;
      location?: string;
    }): Promise<ActionResult<{ needsEmailConfirmation?: boolean }>> => {
      if (!isSupabaseMode) {
        const exists = demoState.profiles.some(
          (p) => p.email.toLowerCase() === input.email.trim().toLowerCase()
        );
        if (exists) {
          return {
            ok: false,
            error: "An account with this email already exists in Demo Mode.",
          };
        }
        const id = `demo-user-${Date.now()}`;
        const newProfile: Profile = {
          id,
          full_name: input.fullName.trim(),
          email: input.email.trim(),
          phone: input.phone?.trim() || null,
          avatar_url: null,
          location: input.location?.trim() || null,
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          role: "user",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setDemoState((prev) => ({
          ...prev,
          profiles: [...prev.profiles, newProfile],
          currentUserId: id,
        }));
        return { ok: true, data: { needsEmailConfirmation: false } };
      }

      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signUp({
          email: input.email,
          password: input.password,
          options: {
            data: {
              full_name: input.fullName,
              phone: input.phone || "",
              location: input.location || "",
            },
          },
        });
        if (error) return { ok: false, error: error.message };
        if (data.session) {
          await refreshAll();
          return { ok: true, data: { needsEmailConfirmation: false } };
        }
        return { ok: true, data: { needsEmailConfirmation: true } };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Registration failed.",
        };
      }
    },
    [isSupabaseMode, demoState.profiles, userLocation, refreshAll]
  );

  const loginDemoUser = useCallback(
    (role: "user" | "admin") => {
      if (isSupabaseMode) return;
      const targetId = role === "admin" ? "demo-admin-1" : "demo-user-1";
      setDemoState((prev) => ({ ...prev, currentUserId: targetId }));
    },
    [isSupabaseMode]
  );

  const logout = useCallback(async () => {
    if (!isSupabaseMode) {
      setDemoState((prev) => ({ ...prev, currentUserId: null }));
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    await refreshAll();
  }, [isSupabaseMode, refreshAll]);

  // --------------------------------------------------------------------------
  // LISTINGS CRUD
  // --------------------------------------------------------------------------
  const createListing = useCallback(
    async (payload: CreateListingPayload): Promise<ActionResult<Listing>> => {
      if (!activeUser) {
        return { ok: false, error: "Please sign in to post a material listing." };
      }

      if (!isSupabaseMode) {
        const id = `demo-listing-${Date.now()}`;
        const urls =
          payload.imagePreviewUrls && payload.imagePreviewUrls.length > 0
            ? payload.imagePreviewUrls
            : ["/images/materials/floor-tiles.jpg"];
        const newListing: Listing = {
          id,
          seller_id: activeUser.id,
          category_id: payload.categoryId,
          title: payload.title,
          description: payload.description,
          price: payload.price,
          original_price: payload.originalPrice ?? null,
          quantity: payload.quantity,
          unit: payload.unit,
          condition: payload.condition,
          location: payload.location,
          latitude: payload.latitude,
          longitude: payload.longitude,
          pickup_available: payload.pickupAvailable,
          delivery_available: payload.deliveryAvailable,
          delivery_fee: payload.deliveryFee ?? null,
          pickup_instructions: payload.pickupInstructions ?? null,
          invoice_url: payload.invoiceFile ? `demo-invoice-${payload.invoiceFile.name}` : null,
          status: "active",
          verification_status: payload.invoiceFile ? "pending_review" : "unverified",
          estimated_weight_kg: payload.estimatedWeightKg ?? null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          is_demo: true,
          images: urls.map((url, idx) => ({
            id: `img-${id}-${idx}`,
            listing_id: id,
            image_url: url,
            display_order: idx,
          })),
        };

        setDemoState((prev) => {
          const nextNotifications = [...prev.notifications];
          // Check nearby alert match (avoid duplicate for same listing)
          const matchesCategory =
            prev.preferences.preferred_categories.length === 0 ||
            prev.preferences.preferred_categories.includes(payload.categoryId);
          const dist = calculateHaversineKm(
            userLocation.latitude,
            userLocation.longitude,
            payload.latitude,
            payload.longitude
          );
          const withinRadius =
            dist === null || dist <= prev.preferences.preferred_radius_km;
          if (
            prev.preferences.nearby_alerts_enabled &&
            matchesCategory &&
            withinRadius &&
            !nextNotifications.some(
              (n) =>
                n.related_listing_id === id && n.type === "nearby_alert"
            )
          ) {
            nextNotifications.unshift({
              id: `notif-${Date.now()}`,
              user_id: activeUser.id,
              type: "nearby_alert",
              title: "New Surplus Material Listed",
              body: `${payload.title} in ${payload.location}.`,
              link: `/product/${id}`,
              related_listing_id: id,
              is_read: false,
              created_at: new Date().toISOString(),
            });
          }

          return {
            ...prev,
            listings: [newListing, ...prev.listings],
            notifications: nextNotifications,
          };
        });

        return { ok: true, data: newListing };
      }

      try {
        const supabase = createClient();
        let invoicePath: string | null = null;

        if (payload.invoiceFile) {
          const ext = payload.invoiceFile.name.split(".").pop() || "pdf";
          const filePath = `${activeUser.id}/invoices/${Date.now()}.${ext}`;
          const { error: invErr } = await supabase.storage
            .from("listing-invoices")
            .upload(filePath, payload.invoiceFile);
          if (invErr) throw new Error(`Invoice upload failed: ${invErr.message}`);
          invoicePath = filePath;
        }

        const { data: created, error: insertErr } = await supabase
          .from("listings")
          .insert({
            seller_id: activeUser.id,
            category_id: payload.categoryId,
            title: payload.title,
            description: payload.description,
            price: payload.price,
            original_price: payload.originalPrice ?? null,
            quantity: payload.quantity,
            unit: payload.unit,
            condition: payload.condition,
            location: payload.location,
            latitude: payload.latitude,
            longitude: payload.longitude,
            pickup_available: payload.pickupAvailable,
            delivery_available: payload.deliveryAvailable,
            delivery_fee: payload.deliveryFee ?? null,
            pickup_instructions: payload.pickupInstructions ?? null,
            invoice_url: invoicePath,
            verification_status: invoicePath ? "pending_review" : "unverified",
            estimated_weight_kg: payload.estimatedWeightKg ?? null,
          })
          .select("*")
          .single();

        if (insertErr) throw new Error(insertErr.message);

        if (payload.imageFiles.length > 0) {
          const imageRows: {
            listing_id: string;
            image_url: string;
            display_order: number;
          }[] = [];

          for (let i = 0; i < payload.imageFiles.length; i++) {
            const file = payload.imageFiles[i];
            const ext = file.name.split(".").pop() || "jpg";
            const storagePath = `${activeUser.id}/${created.id}/${Date.now()}-${i}.${ext}`;
            const { error: uploadErr } = await supabase.storage
              .from("listing-images")
              .upload(storagePath, file);
            if (uploadErr) {
              throw new Error(`Image upload failed: ${uploadErr.message}`);
            }
            const {
              data: { publicUrl },
            } = supabase.storage
              .from("listing-images")
              .getPublicUrl(storagePath);
            imageRows.push({
              listing_id: created.id,
              image_url: publicUrl,
              display_order: i,
            });
          }

          const { error: imgInsertErr } = await supabase
            .from("listing_images")
            .insert(imageRows);
          if (imgInsertErr) throw new Error(imgInsertErr.message);
        }

        await refreshAll();
        return { ok: true, data: created as Listing };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error ? err.message : "Failed to publish listing.",
        };
      }
    },
    [activeUser, isSupabaseMode, userLocation, refreshAll]
  );

  const updateListing = useCallback(
    async (
      listingId: string,
      updates: Partial<Listing>
    ): Promise<ActionResult> => {
      if (!activeUser) return { ok: false, error: "Authentication required." };

      if (!isSupabaseMode) {
        setDemoState((prev) => ({
          ...prev,
          listings: prev.listings.map((l) =>
            l.id === listingId &&
            (l.seller_id === activeUser.id || activeUser.role === "admin")
              ? { ...l, ...updates, updated_at: new Date().toISOString() }
              : l
          ),
        }));
        return { ok: true };
      }

      try {
        const supabase = createClient();
        const { error } = await supabase
          .from("listings")
          .update(updates)
          .eq("id", listingId);
        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Update failed.",
        };
      }
    },
    [activeUser, isSupabaseMode, refreshAll]
  );

  const deleteListing = useCallback(
    async (listingId: string): Promise<ActionResult> => {
      if (!activeUser) return { ok: false, error: "Authentication required." };

      if (!isSupabaseMode) {
        setDemoState((prev) => ({
          ...prev,
          listings: prev.listings.filter(
            (l) =>
              !(
                l.id === listingId &&
                (l.seller_id === activeUser.id || activeUser.role === "admin")
              )
          ),
          wishlistIds: prev.wishlistIds.filter((id) => id !== listingId),
        }));
        return { ok: true };
      }

      try {
        const supabase = createClient();
        const { error } = await supabase
          .from("listings")
          .delete()
          .eq("id", listingId);
        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Delete failed.",
        };
      }
    },
    [activeUser, isSupabaseMode, refreshAll]
  );

  // --------------------------------------------------------------------------
  // WISHLIST
  // --------------------------------------------------------------------------
  const toggleWishlist = useCallback(
    async (listingId: string): Promise<ActionResult<boolean>> => {
      if (!activeUser) {
        return { ok: false, error: "Sign in to save items to your wishlist." };
      }

      if (!isSupabaseMode) {
        const exists = demoState.wishlistIds.includes(listingId);
        setDemoState((prev) => ({
          ...prev,
          wishlistIds: exists
            ? prev.wishlistIds.filter((id) => id !== listingId)
            : Array.from(new Set([...prev.wishlistIds, listingId])),
        }));
        return { ok: true, data: !exists };
      }

      try {
        const supabase = createClient();
        const exists = supaWishlistIds.includes(listingId);
        if (exists) {
          const { error } = await supabase
            .from("wishlists")
            .delete()
            .eq("user_id", activeUser.id)
            .eq("listing_id", listingId);
          if (error) return { ok: false, error: error.message };
          setSupaWishlistIds((prev) => prev.filter((id) => id !== listingId));
          return { ok: true, data: false };
        } else {
          const { error } = await supabase
            .from("wishlists")
            .insert({ user_id: activeUser.id, listing_id: listingId });
          if (error) return { ok: false, error: error.message };
          setSupaWishlistIds((prev) =>
            prev.includes(listingId) ? prev : [...prev, listingId]
          );
          return { ok: true, data: true };
        }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Wishlist update failed.",
        };
      }
    },
    [activeUser, isSupabaseMode, demoState.wishlistIds, supaWishlistIds]
  );

  // --------------------------------------------------------------------------
  // CHAT SYSTEM
  // --------------------------------------------------------------------------
  const startOrGetConversation = useCallback(
    async (
      listingId: string,
      sellerId: string
    ): Promise<ActionResult<string>> => {
      if (!activeUser) {
        return { ok: false, error: "Please sign in to message the seller." };
      }
      if (activeUser.id === sellerId) {
        return { ok: false, error: "You cannot message yourself on your own listing." };
      }

      if (!isSupabaseMode) {
        const existing = demoState.conversations.find(
          (c) =>
            c.listing_id === listingId &&
            c.buyer_id === activeUser.id &&
            c.seller_id === sellerId
        );
        if (existing) return { ok: true, data: existing.id };
        const id = `demo-conv-${Date.now()}`;
        const conv: Conversation = {
          id,
          listing_id: listingId,
          buyer_id: activeUser.id,
          seller_id: sellerId,
          last_message_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        };
        setDemoState((prev) => ({
          ...prev,
          conversations: [conv, ...prev.conversations],
        }));
        return { ok: true, data: id };
      }

      try {
        const supabase = createClient();
        const { data: existing } = await supabase
          .from("conversations")
          .select("id")
          .eq("listing_id", listingId)
          .eq("buyer_id", activeUser.id)
          .eq("seller_id", sellerId)
          .maybeSingle();

        if (existing?.id) return { ok: true, data: existing.id };

        const { data: created, error } = await supabase
          .from("conversations")
          .insert({
            listing_id: listingId,
            buyer_id: activeUser.id,
            seller_id: sellerId,
          })
          .select("id")
          .single();

        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true, data: created.id };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error ? err.message : "Could not start conversation.",
        };
      }
    },
    [activeUser, isSupabaseMode, demoState.conversations, refreshAll]
  );

  const sendMessage = useCallback(
    async (conversationId: string, content: string): Promise<ActionResult> => {
      if (!activeUser) return { ok: false, error: "Sign in to send messages." };
      const trimmed = content.trim();
      if (!trimmed) return { ok: false, error: "Message cannot be empty." };

      if (!isSupabaseMode) {
        const conv = demoState.conversations.find((c) => c.id === conversationId);
        if (
          !conv ||
          (conv.buyer_id !== activeUser.id && conv.seller_id !== activeUser.id)
        ) {
          return { ok: false, error: "Unauthorized conversation access." };
        }
        const now = new Date().toISOString();
        const msg: Message = {
          id: `demo-msg-${Date.now()}`,
          conversation_id: conversationId,
          sender_id: activeUser.id,
          content: trimmed,
          is_read: false,
          created_at: now,
        };
        setDemoState((prev) => ({
          ...prev,
          messages: [...prev.messages, msg],
          conversations: prev.conversations.map((c) =>
            c.id === conversationId ? { ...c, last_message_at: now } : c
          ),
        }));
        return { ok: true };
      }

      try {
        const supabase = createClient();
        const { error } = await supabase.from("messages").insert({
          conversation_id: conversationId,
          sender_id: activeUser.id,
          content: trimmed,
        });
        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to send message.",
        };
      }
    },
    [activeUser, isSupabaseMode, demoState.conversations, refreshAll]
  );

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      if (!activeUser) return;
      if (!isSupabaseMode) {
        setDemoState((prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.conversation_id === conversationId &&
            m.sender_id !== activeUser.id
              ? { ...m, is_read: true }
              : m
          ),
        }));
        return;
      }

      const supabase = createClient();
      await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("conversation_id", conversationId)
        .neq("sender_id", activeUser.id);
    },
    [activeUser, isSupabaseMode]
  );

  // --------------------------------------------------------------------------
  // TRANSACTIONS & REVIEWS
  // --------------------------------------------------------------------------
  const recordCompletedExchange = useCallback(
    async (
      listingId: string,
      buyerId: string,
      agreedPrice: number,
      quantity: number
    ): Promise<ActionResult<Transaction>> => {
      if (!activeUser) return { ok: false, error: "Authentication required." };

      if (!isSupabaseMode) {
        const listing = demoState.listings.find((l) => l.id === listingId);
        if (!listing) return { ok: false, error: "Listing not found." };
        const tx: Transaction = {
          id: `demo-tx-${Date.now()}`,
          listing_id: listingId,
          buyer_id: buyerId,
          seller_id: listing.seller_id,
          agreed_price: agreedPrice,
          quantity,
          status: "completed",
          completed_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        };
        setDemoState((prev) => ({
          ...prev,
          transactions: [tx, ...prev.transactions],
          listings: prev.listings.map((l) =>
            l.id === listingId ? { ...l, status: "sold" } : l
          ),
        }));
        return { ok: true, data: tx };
      }

      try {
        const supabase = createClient();
        const listing = supaListings.find((l) => l.id === listingId);
        if (!listing) return { ok: false, error: "Listing not found." };
        const { data, error } = await supabase
          .from("transactions")
          .insert({
            listing_id: listingId,
            buyer_id: buyerId,
            seller_id: listing.seller_id,
            agreed_price: agreedPrice,
            quantity,
            status: "completed",
            completed_at: new Date().toISOString(),
          })
          .select("*")
          .single();
        if (error) return { ok: false, error: error.message };
        await supabase
          .from("listings")
          .update({ status: "sold" })
          .eq("id", listingId);
        await refreshAll();
        return { ok: true, data: data as Transaction };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Transaction error.",
        };
      }
    },
    [activeUser, isSupabaseMode, demoState.listings, supaListings, refreshAll]
  );

  const submitReview = useCallback(
    async (input: {
      transactionId: string;
      listingId: string | null;
      sellerId: string;
      rating: number;
      comment: string;
    }): Promise<ActionResult> => {
      if (!activeUser) return { ok: false, error: "Sign in to submit a review." };

      if (!isSupabaseMode) {
        const tx = demoState.transactions.find(
          (t) =>
            t.id === input.transactionId &&
            t.buyer_id === activeUser.id &&
            t.status === "completed"
        );
        if (!tx) {
          return {
            ok: false,
            error:
              "Only buyers with a completed transaction can leave a review for this seller.",
          };
        }
        const alreadyReviewed = demoState.reviews.some(
          (r) => r.transaction_id === input.transactionId
        );
        if (alreadyReviewed) {
          return {
            ok: false,
            error: "You have already reviewed this completed transaction.",
          };
        }
        const newReview: Review = {
          id: `demo-rev-${Date.now()}`,
          transaction_id: input.transactionId,
          listing_id: input.listingId,
          reviewer_id: activeUser.id,
          seller_id: input.sellerId,
          rating: input.rating,
          comment: input.comment.trim(),
          is_reported: false,
          created_at: new Date().toISOString(),
        };
        setDemoState((prev) => ({
          ...prev,
          reviews: [newReview, ...prev.reviews],
        }));
        return { ok: true };
      }

      try {
        const supabase = createClient();
        const { error } = await supabase.from("reviews").insert({
          transaction_id: input.transactionId,
          listing_id: input.listingId,
          reviewer_id: activeUser.id,
          seller_id: input.sellerId,
          rating: input.rating,
          comment: input.comment.trim(),
        });
        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to submit review.",
        };
      }
    },
    [
      activeUser,
      isSupabaseMode,
      demoState.transactions,
      demoState.reviews,
      refreshAll,
    ]
  );

  // --------------------------------------------------------------------------
  // REPORTS
  // --------------------------------------------------------------------------
  const submitReport = useCallback(
    async (input: {
      listingId: string;
      reason: string;
      details?: string;
    }): Promise<ActionResult> => {
      if (!activeUser) return { ok: false, error: "Sign in to report a listing." };

      if (!isSupabaseMode) {
        const newReport: Report = {
          id: `demo-rep-${Date.now()}`,
          listing_id: input.listingId,
          reporter_id: activeUser.id,
          reason: input.reason,
          details: input.details?.trim() || null,
          status: "open",
          admin_notes: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setDemoState((prev) => ({
          ...prev,
          reports: [newReport, ...prev.reports],
        }));
        return { ok: true };
      }

      try {
        const supabase = createClient();
        const { error } = await supabase.from("reports").insert({
          listing_id: input.listingId,
          reporter_id: activeUser.id,
          reason: input.reason,
          details: input.details?.trim() || null,
        });
        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to submit report.",
        };
      }
    },
    [activeUser, isSupabaseMode, refreshAll]
  );

  // --------------------------------------------------------------------------
  // PROFILE, PREFERENCES & NOTIFICATIONS
  // --------------------------------------------------------------------------
  const updateProfile = useCallback(
    async (updates: {
      fullName: string;
      phone?: string;
      location?: string;
      latitude?: number | null;
      longitude?: number | null;
      avatarFile?: File | null;
    }): Promise<ActionResult> => {
      if (!activeUser) return { ok: false, error: "Authentication required." };

      if (!isSupabaseMode) {
        setDemoState((prev) => ({
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === activeUser.id
              ? {
                  ...p,
                  full_name: updates.fullName.trim(),
                  phone: updates.phone?.trim() || null,
                  location: updates.location?.trim() || null,
                  latitude:
                    updates.latitude !== undefined
                      ? updates.latitude
                      : p.latitude,
                  longitude:
                    updates.longitude !== undefined
                      ? updates.longitude
                      : p.longitude,
                  updated_at: new Date().toISOString(),
                }
              : p
          ),
        }));
        return { ok: true };
      }

      try {
        const supabase = createClient();
        let avatarUrl = activeUser.avatar_url;
        if (updates.avatarFile) {
          const ext = updates.avatarFile.name.split(".").pop() || "jpg";
          const path = `${activeUser.id}/avatar-${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("avatars")
            .upload(path, updates.avatarFile);
          if (upErr) throw new Error(upErr.message);
          avatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data
            .publicUrl;
        }
        const { error } = await supabase
          .from("profiles")
          .update({
            full_name: updates.fullName.trim(),
            phone: updates.phone?.trim() || null,
            location: updates.location?.trim() || null,
            latitude: updates.latitude ?? activeUser.latitude,
            longitude: updates.longitude ?? activeUser.longitude,
            avatar_url: avatarUrl,
          })
          .eq("id", activeUser.id);
        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to update profile.",
        };
      }
    },
    [activeUser, isSupabaseMode, refreshAll]
  );

  const updatePreferences = useCallback(
    async (updates: Partial<UserPreferences>): Promise<ActionResult> => {
      if (!activeUser) return { ok: false, error: "Authentication required." };

      if (!isSupabaseMode) {
        setDemoState((prev) => ({
          ...prev,
          preferences: {
            ...prev.preferences,
            ...updates,
            user_id: activeUser.id,
            updated_at: new Date().toISOString(),
          },
        }));
        return { ok: true };
      }

      try {
        const supabase = createClient();
        const { error } = await supabase.from("user_preferences").upsert({
          user_id: activeUser.id,
          preferred_categories:
            updates.preferred_categories ?? supaPreferences.preferred_categories,
          preferred_radius_km:
            updates.preferred_radius_km ?? supaPreferences.preferred_radius_km,
          nearby_alerts_enabled:
            updates.nearby_alerts_enabled ?? supaPreferences.nearby_alerts_enabled,
          wishlist_alerts_enabled:
            updates.wishlist_alerts_enabled ??
            supaPreferences.wishlist_alerts_enabled,
        });
        if (error) return { ok: false, error: error.message };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error ? err.message : "Failed to save preferences.",
        };
      }
    },
    [activeUser, isSupabaseMode, supaPreferences, refreshAll]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (!isSupabaseMode) {
        setDemoState((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) =>
            n.id === notificationId ? { ...n, is_read: true } : n
          ),
        }));
        return;
      }
      const supabase = createClient();
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", notificationId);
      setSupaNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      );
    },
    [isSupabaseMode]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!activeUser) return;
    if (!isSupabaseMode) {
      setDemoState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
      }));
      return;
    }
    const supabase = createClient();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", activeUser.id);
    setSupaNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, [activeUser, isSupabaseMode]);

  // --------------------------------------------------------------------------
  // ADMIN ACTIONS
  // --------------------------------------------------------------------------
  const adminUpdateListing = useCallback(
    async (
      listingId: string,
      updates: { status?: ListingStatus; verification_status?: VerificationStatus }
    ): Promise<ActionResult> => {
      if (!activeUser || activeUser.role !== "admin") {
        return { ok: false, error: "Administrator privileges required." };
      }

      if (!isSupabaseMode) {
        setDemoState((prev) => ({
          ...prev,
          listings: prev.listings.map((l) =>
            l.id === listingId
              ? { ...l, ...updates, updated_at: new Date().toISOString() }
              : l
          ),
        }));
        return { ok: true };
      }

      try {
        const res = await fetch(`/api/admin/listings/${listingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        const json = await res.json();
        if (!res.ok) return { ok: false, error: json.error || "Admin update failed." };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Admin request failed.",
        };
      }
    },
    [activeUser, isSupabaseMode, refreshAll]
  );

  const adminUpdateReport = useCallback(
    async (
      reportId: string,
      status: ReportStatus,
      adminNotes?: string
    ): Promise<ActionResult> => {
      if (!activeUser || activeUser.role !== "admin") {
        return { ok: false, error: "Administrator privileges required." };
      }

      if (!isSupabaseMode) {
        setDemoState((prev) => ({
          ...prev,
          reports: prev.reports.map((r) =>
            r.id === reportId
              ? {
                  ...r,
                  status,
                  admin_notes: adminNotes ?? r.admin_notes,
                  updated_at: new Date().toISOString(),
                }
              : r
          ),
        }));
        return { ok: true };
      }

      try {
        const res = await fetch(`/api/admin/reports/${reportId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, admin_notes: adminNotes }),
        });
        const json = await res.json();
        if (!res.ok) return { ok: false, error: json.error || "Report update failed." };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Admin request failed.",
        };
      }
    },
    [activeUser, isSupabaseMode, refreshAll]
  );

  const adminCreateCategory = useCallback(
    async (input: {
      name: string;
      slug: string;
      description?: string;
      icon?: string;
    }): Promise<ActionResult> => {
      if (!activeUser || activeUser.role !== "admin") {
        return { ok: false, error: "Administrator privileges required." };
      }

      if (!isSupabaseMode) {
        const cat: Category = {
          id: `cat-${Date.now()}`,
          name: input.name.trim(),
          slug: input.slug.trim(),
          description: input.description?.trim() || null,
          icon: input.icon || "Package",
          sort_order: demoState.categories.length + 1,
          created_at: new Date().toISOString(),
        };
        setDemoState((prev) => ({
          ...prev,
          categories: [...prev.categories, cat],
        }));
        return { ok: true };
      }

      try {
        const res = await fetch("/api/admin/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const json = await res.json();
        if (!res.ok) return { ok: false, error: json.error || "Create failed." };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Create failed.",
        };
      }
    },
    [activeUser, isSupabaseMode, demoState.categories.length, refreshAll]
  );

  const adminDeleteCategory = useCallback(
    async (categoryId: string): Promise<ActionResult> => {
      if (!activeUser || activeUser.role !== "admin") {
        return { ok: false, error: "Administrator privileges required." };
      }

      if (!isSupabaseMode) {
        const inUse = demoState.listings.some(
          (l) => l.category_id === categoryId
        );
        if (inUse) {
          return {
            ok: false,
            error: "Cannot delete a category that still has active listings.",
          };
        }
        setDemoState((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c.id !== categoryId),
        }));
        return { ok: true };
      }

      try {
        const res = await fetch(`/api/admin/categories/${categoryId}`, {
          method: "DELETE",
        });
        const json = await res.json();
        if (!res.ok) return { ok: false, error: json.error || "Delete failed." };
        await refreshAll();
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Delete failed.",
        };
      }
    },
    [activeUser, isSupabaseMode, demoState.listings, refreshAll]
  );

  const value: AppContextValue = {
    isSupabaseMode,
    isLoading,
    backendError,
    user: activeUser,
    categories: isSupabaseMode ? supaCategories : demoState.categories,
    listings: isSupabaseMode ? supaListings : enrichedDemoListings,
    wishlistIds: isSupabaseMode ? supaWishlistIds : demoState.wishlistIds,
    conversations: isSupabaseMode
      ? supaConversations.map((c) => ({
          ...c,
          last_message:
            supaMessages
              .filter((m) => m.conversation_id === c.id)
              .slice(-1)[0] ?? null,
          unread_count: supaMessages.filter(
            (m) =>
              m.conversation_id === c.id &&
              !m.is_read &&
              m.sender_id !== activeUser?.id
          ).length,
        }))
      : enrichedDemoConversations,
    messages: isSupabaseMode ? supaMessages : demoState.messages,
    notifications: isSupabaseMode
      ? supaNotifications
      : activeUser
      ? demoState.notifications.filter((n) => n.user_id === activeUser.id)
      : [],
    reviews: isSupabaseMode
      ? supaReviews
      : demoState.reviews.map((r) => ({
          ...r,
          reviewer: demoState.profiles.find((p) => p.id === r.reviewer_id),
        })),
    transactions: isSupabaseMode
      ? supaTransactions
      : demoState.transactions.map((t) => ({
          ...t,
          listing: demoState.listings.find((l) => l.id === t.listing_id),
          buyer: demoState.profiles.find((p) => p.id === t.buyer_id),
          seller: demoState.profiles.find((p) => p.id === t.seller_id),
        })),
    reports: isSupabaseMode
      ? supaReports
      : demoState.reports.map((rep) => ({
          ...rep,
          listing: demoState.listings.find((l) => l.id === rep.listing_id),
          reporter: demoState.profiles.find((p) => p.id === rep.reporter_id),
        })),
    profiles: isSupabaseMode ? supaProfiles : demoState.profiles,
    preferences: isSupabaseMode ? supaPreferences : demoState.preferences,
    userLocation,
    setUserLocation,
    requestBrowserLocation,
    refreshAll,
    loginWithEmail,
    registerUser,
    loginDemoUser,
    logout,
    createListing,
    updateListing,
    deleteListing,
    toggleWishlist,
    startOrGetConversation,
    sendMessage,
    markConversationRead,
    recordCompletedExchange,
    submitReview,
    submitReport,
    updateProfile,
    updatePreferences,
    markNotificationRead,
    markAllNotificationsRead,
    adminUpdateListing,
    adminUpdateReport,
    adminCreateCategory,
    adminDeleteCategory,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return ctx;
}
