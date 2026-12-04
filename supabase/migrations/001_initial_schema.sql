-- ============================================================================
-- SAVER – Construction Surplus Marketplace
-- Initial PostgreSQL Schema, Indexes, Triggers, Storage & Row Level Security
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  avatar_url text,
  location text,
  latitude double precision,
  longitude double precision,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  icon text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. LISTINGS
-- ----------------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  title text not null,
  description text not null,
  price numeric(12, 2) not null check (price >= 0),
  original_price numeric(12, 2) check (original_price is null or original_price >= 0),
  quantity numeric(10, 2) not null check (quantity > 0),
  unit text not null,
  condition text not null check (condition in ('Brand New', 'Unused Surplus', 'Slightly Used', 'Reusable')),
  location text not null,
  latitude double precision,
  longitude double precision,
  pickup_available boolean not null default true,
  delivery_available boolean not null default false,
  delivery_fee numeric(10, 2) check (delivery_fee is null or delivery_fee >= 0),
  pickup_instructions text,
  invoice_url text,
  status text not null default 'active' check (status in ('active', 'reserved', 'sold', 'removed')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified', 'pending_review', 'verified', 'rejected')),
  estimated_weight_kg numeric(10, 2) check (estimated_weight_kg is null or estimated_weight_kg >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listings_seller_id on public.listings(seller_id);
create index if not exists idx_listings_category_id on public.listings(category_id);
create index if not exists idx_listings_status_created on public.listings(status, created_at desc);
create index if not exists idx_listings_condition on public.listings(condition);
create index if not exists idx_listings_coords on public.listings(latitude, longitude);

-- ----------------------------------------------------------------------------
-- 4. LISTING IMAGES
-- ----------------------------------------------------------------------------
create table if not exists public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  image_url text not null,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_listing_images_listing_id on public.listing_images(listing_id, display_order);

-- ----------------------------------------------------------------------------
-- 5. WISHLISTS
-- ----------------------------------------------------------------------------
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

create index if not exists idx_wishlists_user_id on public.wishlists(user_id);

-- ----------------------------------------------------------------------------
-- 6. CONVERSATIONS
-- ----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (listing_id, buyer_id, seller_id),
  check (buyer_id <> seller_id)
);

create index if not exists idx_conversations_buyer_id on public.conversations(buyer_id, last_message_at desc);
create index if not exists idx_conversations_seller_id on public.conversations(seller_id, last_message_at desc);

-- ----------------------------------------------------------------------------
-- 7. MESSAGES
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_id on public.messages(conversation_id, created_at asc);

-- ----------------------------------------------------------------------------
-- 8. TRANSACTIONS
-- ----------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  agreed_price numeric(12, 2) not null check (agreed_price >= 0),
  quantity numeric(10, 2) not null check (quantity > 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check (buyer_id <> seller_id)
);

create index if not exists idx_transactions_buyer_id on public.transactions(buyer_id);
create index if not exists idx_transactions_seller_id on public.transactions(seller_id);
create index if not exists idx_transactions_listing_id on public.transactions(listing_id);

-- ----------------------------------------------------------------------------
-- 9. REVIEWS
-- ----------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null unique references public.transactions(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(trim(comment)) >= 3),
  is_reported boolean not null default false,
  created_at timestamptz not null default now(),
  check (reviewer_id <> seller_id)
);

create index if not exists idx_reviews_seller_id on public.reviews(seller_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 10. REPORTS
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_status on public.reports(status, created_at desc);

-- ----------------------------------------------------------------------------
-- 11. NOTIFICATIONS
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('message', 'listing_update', 'wishlist_alert', 'nearby_alert', 'system')),
  title text not null,
  body text not null,
  link text,
  related_listing_id uuid references public.listings(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on public.notifications(user_id, created_at desc);
create unique index if not exists idx_notifications_dedup_listing
  on public.notifications(user_id, type, related_listing_id)
  where type in ('nearby_alert', 'wishlist_alert') and related_listing_id is not null;

-- ----------------------------------------------------------------------------
-- 12. USER PREFERENCES
-- ----------------------------------------------------------------------------
create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  preferred_categories uuid[] not null default '{}',
  preferred_radius_km integer not null default 10 check (preferred_radius_km in (1, 3, 5, 10, 20, 50)),
  nearby_alerts_enabled boolean not null default true,
  wishlist_alerts_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger trg_listings_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

-- Prevent non-admins from escalating role or verifying their own listings
create or replace function public.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only administrators may modify user roles';
  end if;
  return new;
end;
$$;

create trigger trg_guard_profile_role
  before update on public.profiles
  for each row execute function public.guard_profile_role_change();

create or replace function public.guard_listing_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.verification_status = 'verified' and not public.is_admin() then
      new.verification_status := case
        when new.invoice_url is not null and length(trim(new.invoice_url)) > 0 then 'pending_review'
        else 'unverified'
      end;
    end if;
  elsif tg_op = 'UPDATE' then
    if new.verification_status is distinct from old.verification_status and not public.is_admin() then
      if new.verification_status in ('verified', 'rejected') then
        raise exception 'Only administrators may verify or reject listings';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_guard_listing_verification
  before insert or update on public.listings
  for each row execute function public.guard_listing_verification();

-- Auto-create profile and preferences on auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone, location)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'location'), '')
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Touch conversation last_message_at when a message is sent
create or replace function public.touch_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

create trigger trg_touch_conversation
  after insert on public.messages
  for each row execute function public.touch_conversation_on_message();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.wishlists enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.transactions enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.user_preferences enable row level security;

-- PROFILES
create policy "Public profiles are viewable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile or admins"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- CATEGORIES
create policy "Categories are viewable by everyone"
  on public.categories for select
  using (true);

create policy "Only admins can insert categories"
  on public.categories for insert
  with check (public.is_admin());

create policy "Only admins can update categories"
  on public.categories for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete categories"
  on public.categories for delete
  using (public.is_admin());

-- LISTINGS
create policy "Active and sold listings are publicly viewable"
  on public.listings for select
  using (
    status in ('active', 'reserved', 'sold')
    or seller_id = auth.uid()
    or public.is_admin()
  );

create policy "Authenticated users can create their own listings"
  on public.listings for insert
  with check (auth.uid() = seller_id);

create policy "Sellers or admins can update listings"
  on public.listings for update
  using (auth.uid() = seller_id or public.is_admin())
  with check (auth.uid() = seller_id or public.is_admin());

create policy "Sellers or admins can delete listings"
  on public.listings for delete
  using (auth.uid() = seller_id or public.is_admin());

-- LISTING IMAGES
create policy "Listing images follow listing visibility"
  on public.listing_images for select
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and (l.status in ('active', 'reserved', 'sold') or l.seller_id = auth.uid() or public.is_admin())
    )
  );

create policy "Sellers can manage images on their own listings"
  on public.listing_images for insert
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and (l.seller_id = auth.uid() or public.is_admin())
    )
  );

create policy "Sellers can delete images on their own listings"
  on public.listing_images for delete
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and (l.seller_id = auth.uid() or public.is_admin())
    )
  );

-- WISHLISTS
create policy "Users can view their own wishlists"
  on public.wishlists for select
  using (auth.uid() = user_id);

create policy "Users can add to their own wishlists"
  on public.wishlists for insert
  with check (auth.uid() = user_id);

create policy "Users can remove from their own wishlists"
  on public.wishlists for delete
  using (auth.uid() = user_id);

-- CONVERSATIONS
create policy "Participants can view their conversations"
  on public.conversations for select
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

create policy "Authenticated buyers can start conversations"
  on public.conversations for insert
  with check (auth.uid() = buyer_id and buyer_id <> seller_id);

-- MESSAGES
create policy "Conversation participants can view messages"
  on public.messages for select
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid() or public.is_admin())
    )
  );

create policy "Conversation participants can send messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

create policy "Recipients can mark messages read"
  on public.messages for update
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- TRANSACTIONS
create policy "Participants and admins can view transactions"
  on public.transactions for select
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

create policy "Buyers or sellers can initiate transactions"
  on public.transactions for insert
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);

create policy "Participants or admins can update transactions"
  on public.transactions for update
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin())
  with check (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

-- REVIEWS
create policy "Reviews are publicly viewable"
  on public.reviews for select
  using (true);

create policy "Only eligible buyers with completed transaction can review"
  on public.reviews for insert
  with check (
    auth.uid() = reviewer_id
    and exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and t.buyer_id = auth.uid()
        and t.seller_id = seller_id
        and t.status = 'completed'
    )
  );

create policy "Admins can delete inappropriate reviews"
  on public.reviews for delete
  using (public.is_admin() or auth.uid() = reviewer_id);

-- REPORTS
create policy "Reporters and admins can view reports"
  on public.reports for select
  using (auth.uid() = reporter_id or public.is_admin());

create policy "Authenticated users can submit reports"
  on public.reports for insert
  with check (auth.uid() = reporter_id);

create policy "Only admins can update reports"
  on public.reports for update
  using (public.is_admin())
  with check (public.is_admin());

-- NOTIFICATIONS
create policy "Users can view their own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users can mark their own notifications read"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Authenticated users or system can insert notifications"
  on public.notifications for insert
  with check (auth.uid() = user_id or auth.uid() is not null);

-- USER PREFERENCES
create policy "Users can view their own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Users can upsert their own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- SUPABASE REALTIME PUBLICATION
-- ----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages;
    alter publication supabase_realtime add table public.notifications;
  end if;
exception when duplicate_object then
  null;
end $$;

-- ----------------------------------------------------------------------------
-- STORAGE BUCKETS (Run in Supabase SQL Editor)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('listing-images', 'listing-images', true),
  ('listing-invoices', 'listing-invoices', false),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Public read access for listing images"
  on storage.objects for select
  using (bucket_id in ('listing-images', 'avatars'));

create policy "Authenticated users can upload listing images and avatars"
  on storage.objects for insert
  with check (
    bucket_id in ('listing-images', 'avatars', 'listing-invoices')
    and auth.role() = 'authenticated'
  );

create policy "Users can delete their own storage objects"
  on storage.objects for delete
  using (
    auth.uid()::text = (storage.foldername(name))[1]
    or public.is_admin()
  );
