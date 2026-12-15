-- ============================================================================
-- KisanSetu (KisaanSetu AI) — Supabase PostgreSQL Schema & Row Level Security
-- Tagline: "From Harvest to Highest Value."
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (Linked 1:1 with auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  role text not null default 'farmer' check (role in ('farmer', 'buyer', 'storage_owner')),
  district text not null default 'Jaipur' check (char_length(trim(district)) between 2 and 80),
  primary_crop text not null default 'Tomato' check (char_length(trim(primary_crop)) between 2 and 60),
  location_detail text not null default 'Chomu Block' check (char_length(trim(location_detail)) between 2 and 120),
  phone text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  -- Must only be flipped to true by trusted backend/admin SQL, never by user self-update
  buyer_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile unverified" on public.profiles;
create policy "Users can insert own profile unverified"
  on public.profiles for insert
  to authenticated
  with check (
    auth.uid() = id
    and buyer_verified = false
  );

drop policy if exists "Users can update own profile without self-verifying" on public.profiles;
create policy "Users can update own profile without self-verifying"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and buyer_verified = (select p.buyer_verified from public.profiles p where p.id = auth.uid())
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- Auto-create profile row from auth metadata on sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_lang text;
begin
  v_role := coalesce(new.raw_user_meta_data->>'role', 'farmer');
  if v_role not in ('farmer', 'buyer', 'storage_owner') then
    v_role := 'farmer';
  end if;

  v_lang := coalesce(new.raw_user_meta_data->>'preferred_language', 'en');
  if v_lang not in ('en', 'hi') then
    v_lang := 'en';
  end if;

  insert into public.profiles (id, full_name, role, district, primary_crop, location_detail, preferred_language, buyer_verified)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'KisanSetu User'),
    v_role,
    coalesce(nullif(trim(new.raw_user_meta_data->>'district'), ''), 'Jaipur'),
    coalesce(nullif(trim(new.raw_user_meta_data->>'primary_crop'), ''), 'Tomato'),
    coalesce(nullif(trim(new.raw_user_meta_data->>'location_detail'), ''), 'Local Village Block'),
    v_lang,
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. CROP LISTINGS (Farmer Harvest Lots + Manual Grade A/B/C)
-- ----------------------------------------------------------------------------
create table if not exists public.crop_listings (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  crop_name text not null check (char_length(trim(crop_name)) between 2 and 60),
  quantity_quintals numeric(10, 2) not null check (quantity_quintals > 0 and quantity_quintals <= 50000),
  expected_price_per_qtl numeric(10, 2) not null check (expected_price_per_qtl > 0),
  harvest_date date not null,
  district text not null check (char_length(trim(district)) between 2 and 80),
  grade text not null default 'B' check (grade in ('A', 'B', 'C')),
  quality_notes text,
  photo_url text,
  status text not null default 'open' check (status in ('open', 'countered', 'accepted', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.crop_listings enable row level security;

drop policy if exists "Authenticated users view open listings or own listings" on public.crop_listings;
create policy "Authenticated users view open listings or own listings"
  on public.crop_listings for select
  to authenticated
  using (status = 'open' or status = 'countered' or auth.uid() = farmer_id);

drop policy if exists "Farmers insert own listings" on public.crop_listings;
create policy "Farmers insert own listings"
  on public.crop_listings for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'farmer')
  );

drop policy if exists "Farmers update own listings" on public.crop_listings;
create policy "Farmers update own listings"
  on public.crop_listings for update
  to authenticated
  using (auth.uid() = farmer_id)
  with check (auth.uid() = farmer_id);

drop policy if exists "Farmers delete own listings" on public.crop_listings;
create policy "Farmers delete own listings"
  on public.crop_listings for delete
  to authenticated
  using (auth.uid() = farmer_id);

-- ----------------------------------------------------------------------------
-- 3. BUYER OFFERS
-- ----------------------------------------------------------------------------
create table if not exists public.buyer_offers (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.crop_listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  buyer_org_name text not null check (char_length(trim(buyer_org_name)) between 2 and 100),
  offer_price_per_qtl numeric(10, 2) not null check (offer_price_per_qtl > 0),
  counter_price_per_qtl numeric(10, 2) check (counter_price_per_qtl is null or counter_price_per_qtl > 0),
  status text not null default 'pending' check (status in ('pending', 'countered', 'accepted', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.buyer_offers enable row level security;

drop policy if exists "Buyer or listing farmer can view offers" on public.buyer_offers;
create policy "Buyer or listing farmer can view offers"
  on public.buyer_offers for select
  to authenticated
  using (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.crop_listings l
      where l.id = listing_id and l.farmer_id = auth.uid()
    )
  );

drop policy if exists "Buyers can create offers on open listings" on public.buyer_offers;
create policy "Buyers can create offers on open listings"
  on public.buyer_offers for insert
  to authenticated
  with check (
    auth.uid() = buyer_id
    and status = 'pending'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'buyer')
    and exists (select 1 from public.crop_listings l where l.id = listing_id and l.status in ('open', 'countered'))
  );

drop policy if exists "Farmer or buyer can update offer state" on public.buyer_offers;
create policy "Farmer or buyer can update offer state"
  on public.buyer_offers for update
  to authenticated
  using (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.crop_listings l
      where l.id = listing_id and l.farmer_id = auth.uid()
    )
  )
  with check (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.crop_listings l
      where l.id = listing_id and l.farmer_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4. COLD STORAGES & AUTHORIZED CONTACTS
-- ----------------------------------------------------------------------------
create table if not exists public.cold_storages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 120),
  district text not null check (char_length(trim(district)) between 2 and 80),
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  available_quintals numeric(10, 2) not null check (available_quintals >= 0),
  available_crates integer not null check (available_crates >= 0),
  rate_per_qtl_per_day numeric(8, 2) not null check (rate_per_qtl_per_day > 0),
  supported_crops text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cold_storages enable row level security;

drop policy if exists "Authenticated users view cold storages" on public.cold_storages;
create policy "Authenticated users view cold storages"
  on public.cold_storages for select
  to authenticated
  using (true);

drop policy if exists "Storage owners manage own facilities" on public.cold_storages;
create policy "Storage owners manage own facilities"
  on public.cold_storages for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (
    auth.uid() = owner_id
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'storage_owner')
  );

-- Booking requests table (always starts as pending_provider_confirmation)
create table if not exists public.storage_bookings (
  id uuid primary key default gen_random_uuid(),
  storage_id uuid not null references public.cold_storages(id) on delete cascade,
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  crop_name text not null check (char_length(trim(crop_name)) between 2 and 60),
  quantity_quintals numeric(10, 2) not null check (quantity_quintals > 0),
  duration_days integer not null check (duration_days between 1 and 365),
  estimated_total_cost numeric(12, 2) not null check (estimated_total_cost >= 0),
  status text not null default 'pending_provider_confirmation'
    check (status in ('pending_provider_confirmation', 'confirmed', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.storage_bookings enable row level security;

drop policy if exists "Farmer or facility owner views bookings" on public.storage_bookings;
create policy "Farmer or facility owner views bookings"
  on public.storage_bookings for select
  to authenticated
  using (
    auth.uid() = farmer_id
    or exists (
      select 1 from public.cold_storages cs
      where cs.id = storage_id and cs.owner_id = auth.uid()
    )
  );

drop policy if exists "Farmers create pending bookings only" on public.storage_bookings;
create policy "Farmers create pending bookings only"
  on public.storage_bookings for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and status = 'pending_provider_confirmation'
  );

drop policy if exists "Only storage owner can confirm or reject booking" on public.storage_bookings;
create policy "Only storage owner can confirm or reject booking"
  on public.storage_bookings for update
  to authenticated
  using (
    exists (
      select 1 from public.cold_storages cs
      where cs.id = storage_id and cs.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.cold_storages cs
      where cs.id = storage_id and cs.owner_id = auth.uid()
    )
    and status in ('confirmed', 'rejected')
  );

-- Private storage owner contact details: visible only to owner or farmer with confirmed booking
create table if not exists public.cold_storage_contacts (
  storage_id uuid primary key references public.cold_storages(id) on delete cascade,
  contact_name text not null,
  contact_phone text not null
);

alter table public.cold_storage_contacts enable row level security;

drop policy if exists "Authorized contact access only" on public.cold_storage_contacts;
create policy "Authorized contact access only"
  on public.cold_storage_contacts for select
  to authenticated
  using (
    exists (
      select 1 from public.cold_storages cs
      where cs.id = storage_id and cs.owner_id = auth.uid()
    )
    or exists (
      select 1 from public.storage_bookings sb
      where sb.storage_id = storage_id
        and sb.farmer_id = auth.uid()
        and sb.status = 'confirmed'
    )
  );

drop policy if exists "Storage owner manages own contact" on public.cold_storage_contacts;
create policy "Storage owner manages own contact"
  on public.cold_storage_contacts for all
  to authenticated
  using (
    exists (
      select 1 from public.cold_storages cs
      where cs.id = storage_id and cs.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.cold_storages cs
      where cs.id = storage_id and cs.owner_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 5. DEAL RECORDS (Digital Receipts)
-- ----------------------------------------------------------------------------
create table if not exists public.deal_records (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.crop_listings(id) on delete restrict,
  offer_id uuid not null references public.buyer_offers(id) on delete restrict,
  farmer_id uuid not null references public.profiles(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  crop_name text not null,
  quantity_quintals numeric(10, 2) not null check (quantity_quintals > 0),
  final_price_per_qtl numeric(10, 2) not null check (final_price_per_qtl > 0),
  total_amount numeric(12, 2) not null check (total_amount > 0),
  receipt_code text not null unique,
  created_at timestamptz not null default now()
);

alter table public.deal_records enable row level security;

drop policy if exists "Deal participants view own deals" on public.deal_records;
create policy "Deal participants view own deals"
  on public.deal_records for select
  to authenticated
  using (auth.uid() = farmer_id or auth.uid() = buyer_id);

drop policy if exists "Farmer creates deal record on accepted offer" on public.deal_records;
create policy "Farmer creates deal record on accepted offer"
  on public.deal_records for insert
  to authenticated
  with check (
    auth.uid() = farmer_id
    and exists (
      select 1 from public.buyer_offers bo
      where bo.id = offer_id
        and bo.listing_id = listing_id
        and bo.buyer_id = deal_records.buyer_id
        and bo.status = 'accepted'
    )
  );
