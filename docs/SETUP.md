# SAVER – Setup & Supabase Configuration Guide

## 1. Local Development (Demo Mode)

SAVER runs out of the box in **Demo Mode** when Supabase environment variables are omitted.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. In Demo Mode:
- Sample construction surplus listings, categories, sellers, and reviews load locally.
- You can sign in instantly on `/auth/login` via **Demo User** or **Demo Admin** (or register a local demo user).
- Created listings, wishlist saves, messages, and alert preferences persist in your browser's `localStorage`.

## 2. Connecting a Live Supabase Backend

### Step A: Create a Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. Open **Project Settings → API** and copy:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **Anon / Public Key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - **Service Role Key** (`SUPABASE_SERVICE_ROLE_KEY`, optional, server-only)

### Step B: Configure `.env.local`
Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Security Note:** Never expose `SUPABASE_SERVICE_ROLE_KEY` with a `NEXT_PUBLIC_` prefix or commit `.env.local`.

### Step C: Run SQL Migrations & Seed Data
In the Supabase Dashboard **SQL Editor**, run in order:
1. `supabase/migrations/001_initial_schema.sql` (creates all 12 tables, foreign keys, indexes, RLS policies, storage buckets `listing-images` / `listing-invoices` / `avatars`, triggers, and Realtime subscriptions).
2. `supabase/seed.sql` (populates the 7 construction material categories).

### Step D: Promote an Admin User
After registering your admin account through `/auth/register`, run this in the Supabase SQL Editor to grant admin privileges:

```sql
update public.profiles
set role = 'admin'
where email = 'your-admin@example.com';
```

### Step E: Configure Auth Redirect URLs
In **Authentication → URL Configuration**, add:
- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/auth/callback`, `http://localhost:3000/auth/reset-password`

## 3. Quality Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
```
