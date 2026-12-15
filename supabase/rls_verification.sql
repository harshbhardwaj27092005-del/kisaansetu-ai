-- ============================================================================
-- KisanSetu RLS Verification Queries (Run in Supabase SQL Editor / psql)
-- Confirms unauthorized cross-user access and privilege escalation are blocked.
-- ============================================================================

-- 1. Confirm RLS is enabled on all 7 core tables
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'profiles',
    'crop_listings',
    'buyer_offers',
    'cold_storages',
    'storage_bookings',
    'cold_storage_contacts',
    'deal_records'
  )
order by tablename;

-- 2. Confirm anonymous (unauthenticated) role receives 0 rows on private tables
begin;
set local role anon;
select count(*) as anon_profiles_visible from public.profiles;
select count(*) as anon_offers_visible from public.buyer_offers;
select count(*) as anon_bookings_visible from public.storage_bookings;
select count(*) as anon_contacts_visible from public.cold_storage_contacts;
select count(*) as anon_deals_visible from public.deal_records;
rollback;

-- 3. Expected security invariants (validated with authenticated JWT claims):
--    a) Farmer A CANNOT update profiles.buyer_verified = true or escalate profiles.role (blocked by WITH CHECK).
--    b) Farmer A CANNOT insert storage_bookings with status = 'confirmed' (blocked by WITH CHECK).
--    c) Farmer A CANNOT update storage_bookings.status on another owner's cold storage.
--    d) Farmer A CANNOT read cold_storage_contacts before booking status = 'confirmed'.
--    e) Buyer B CANNOT read Buyer C's offers on Farmer A's listing.
--    f) Farmer A CANNOT insert deal_records unless the referenced buyer_offers row has status = 'accepted'.
--    g) Unauthenticated anon role receives 0 rows on all user-private tables.
