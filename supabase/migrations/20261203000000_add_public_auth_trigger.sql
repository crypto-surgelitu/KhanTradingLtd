-- Phase D1: auto-provision a public `users` row for every new auth user.
--
-- Supabase Auth stores accounts in `auth.users` (UUID ids); the application
-- `users` table (prisma/schema.prisma model User, @@map "users") has TEXT ids
-- and holds app-side profile data. `saved_vehicles.userId` has a strict FK to
-- `users(id)`, so without this trigger a newly signed-up visitor could never
-- save a vehicle (Phase C1 flagged the gap).
--
-- Mirrors Supabase's standard "Managing User Data" trigger pattern, adapted to
-- this schema's introspected conventions: camelCase columns, PascalCase enum
-- type names ("Role"), TEXT primary keys (the auth UUID stored as text).
--
-- APPLICATION STATUS: committed 2026-12-03, NOT applied to the live project
-- yet — applying to the remote database needs owner approval (AGENTS.md
-- Section 10.5, same as the other pending migrations).

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- "createdAt"/"updatedAt" are set explicitly: Prisma's @updatedAt column has
  -- no database default, so relying on defaults would fail on updatedAt.
  -- ON CONFLICT DO NOTHING (no conflict target) so the trigger can NEVER
  -- break an auth signup — including the rare duplicate-email-before-confirm
  -- case, where a second public row would violate the email unique index.
  insert into public.users (id, email, name, role, "createdAt", "updatedAt")
  values (
    new.id::text,
    new.email,
    nullif(new.raw_user_meta_data ->> 'name', ''),
    'CUSTOMER'::"Role",
    now(),
    now()
  )
  on conflict do nothing;
  return new;
end;
$$;

-- Email is NOT NULL on public.users, so phone-only auth rows (no email) are
-- skipped rather than inserting a broken row.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  when (new.email is not null)
  execute function public.handle_new_user();
