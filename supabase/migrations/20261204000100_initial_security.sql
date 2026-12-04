-- SecureStack baseline schema.
-- No client-controlled role column, no public admin account, and no SECURITY DEFINER functions.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

revoke all on table public.profiles from anon;
grant select, insert, update on table public.profiles to authenticated;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Do not trust user_metadata for roles or authorization.
-- Add product-specific tables only with explicit ownership/membership RLS.
-- Keep webhook receipts and integration credentials in a non-exposed schema.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.webhook_receipts (
  provider text not null check (provider in ('stripe', 'shopify')),
  event_id text not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);
revoke all on table private.webhook_receipts from public, anon, authenticated;

-- updated_at is managed by application code or a narrowly scoped trigger added later.
-- No broad grants, views, or privileged functions are created by this migration.