-- Phase 2: `trade-in-photos` bucket + anonymous direct-upload policy.
--
-- Valuation photos are customer-submitted media, so the bucket is PRIVATE:
-- the anonymous role may INSERT (so the browser can upload directly without a
-- server hop — the frontend never gets a server-side upload endpoint) but has
-- NO select policy, so nothing in this bucket is publicly readable. Staff read
-- and manage the objects through the same app_metadata role predicate the
-- Phase 5a buckets use (never user_metadata, which the signed-in user can
-- write). Default deny is the absence of a policy: there is deliberately no
-- anon SELECT / UPDATE / DELETE here.
--
-- APPLICATION STATUS: committed 2026-12-03, NOT applied to the live project
-- yet — applying to the remote database needs owner approval (AGENTS.md
-- Section 10.5). Requires 20261203115800_add_trade_in_photos.sql to be
-- applied first for the submission contract to work end-to-end.

-- 1. Bucket ------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'trade-in-photos',
    'trade-in-photos',
    false,
    8388608,
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Fail loudly if storage RLS has been disabled: the policies below would be
-- inert.
do $$
begin
  if not (
    select relrowsecurity
    from pg_class
    where oid = 'storage.objects'::regclass
  ) then
    raise exception 'storage.objects must have row level security enabled';
  end if;
end
$$;

-- 2. Anonymous direct upload (the Phase 2 requirement) -----------------------

drop policy if exists "trade_in_photos_anon_insert" on storage.objects;
create policy "trade_in_photos_anon_insert"
  on storage.objects
  for insert
  to anon
  with check (bucket_id = 'trade-in-photos');

-- 3. Staff read/manage (parity with the Phase 5a buckets) --------------------

drop policy if exists "trade_in_photos_staff_select" on storage.objects;
create policy "trade_in_photos_staff_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'trade-in-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

drop policy if exists "trade_in_photos_staff_insert" on storage.objects;
create policy "trade_in_photos_staff_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'trade-in-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

drop policy if exists "trade_in_photos_staff_update" on storage.objects;
create policy "trade_in_photos_staff_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'trade-in-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  )
  with check (
    bucket_id = 'trade-in-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

drop policy if exists "trade_in_photos_staff_delete" on storage.objects;
create policy "trade_in_photos_staff_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'trade-in-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );
