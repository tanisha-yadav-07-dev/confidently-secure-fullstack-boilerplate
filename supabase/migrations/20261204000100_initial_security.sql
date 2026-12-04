-- SecureStack baseline schema.
-- No client-controlled role column, no public admin account, and no SECURITY DEFINER functions.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

-- Start from no client grants, then grant only the columns required.
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (id, display_name) on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;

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

-- Keep updated_at accurate without allowing clients to set it directly.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$;

revoke all on function private.set_updated_at() from public, anon, authenticated;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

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

alter table private.webhook_receipts enable row level security;
alter table private.webhook_receipts force row level security;
revoke all on table private.webhook_receipts from public, anon, authenticated;

-- updated_at is server-managed: authenticated clients cannot write this column.
-- No broad grants, views, or privileged functions are created by this migration.
