-- Phase 5a — Supabase Storage buckets and access policies.
--
-- AGENTS.md Section 8: a public bucket for vehicle photography and a PRIVATE
-- bucket for client documents (ID, KRA PIN, finance papers, proofs of
-- payment), with short-lived signed URLs for the private one.
--
-- Roles follow DESIGN.md Section 7.4: owner, manager, accounts, sales, plus
-- the seeded 'ADMIN' value that src/server/auth/guards.ts already accepts.
-- The role is read from `app_metadata` in the JWT, never `user_metadata`:
-- user_metadata is writable by the signed-in user, so trusting it would let
-- any account grant itself access to client documents.
--
-- This migration is additive and idempotent (repo has no applied history yet;
-- `storage.objects` already has RLS enabled by Supabase). It is not applied to
-- the live project by this change — docs/TASKS.md tracks that step.

-- 1. Buckets -----------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'vehicle-photos',
    'vehicle-photos',
    true,
    8388608,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'client-documents',
    'client-documents',
    false,
    8388608,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Fail loudly if storage RLS has been disabled: the policies below would be
-- inert and every client document would be readable through the Storage API.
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

-- 2. vehicle-photos: public read, staff write --------------------------------

drop policy if exists "vehicle_photos_public_read" on storage.objects;
create policy "vehicle_photos_public_read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'vehicle-photos');

drop policy if exists "vehicle_photos_staff_insert" on storage.objects;
create policy "vehicle_photos_staff_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'vehicle-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

drop policy if exists "vehicle_photos_staff_update" on storage.objects;
create policy "vehicle_photos_staff_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  )
  with check (
    bucket_id = 'vehicle-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

drop policy if exists "vehicle_photos_staff_delete" on storage.objects;
create policy "vehicle_photos_staff_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'vehicle-photos'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

-- 3. client-documents: staff only, no anonymous access at all ----------------
-- Default deny is the absence of a policy: there is deliberately no `anon`
-- policy in this section, so an unauthenticated request sees nothing.

drop policy if exists "client_documents_staff_select" on storage.objects;
create policy "client_documents_staff_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'client-documents'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

drop policy if exists "client_documents_staff_insert" on storage.objects;
create policy "client_documents_staff_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'client-documents'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

drop policy if exists "client_documents_staff_update" on storage.objects;
create policy "client_documents_staff_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'client-documents'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  )
  with check (
    bucket_id = 'client-documents'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );

drop policy if exists "client_documents_staff_delete" on storage.objects;
create policy "client_documents_staff_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'client-documents'
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in (
      'ADMIN', 'owner', 'manager', 'accounts', 'sales'
    )
  );
