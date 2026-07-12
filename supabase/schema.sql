-- ============================================================================
-- Yndr — Full schema
-- Run in Supabase SQL editor or via supabase db push
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";
create extension if not exists "unaccent";

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

create table if not exists public.tenants (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  name         text not null,
  description  text,
  hero_image   text,
  default_lat  double precision not null default 0,
  default_lng  double precision not null default 0,
  default_zoom int not null default 12,
  map_style    text default 'mapbox://styles/mapbox/streets-v12',
  brand_color  text default '#92400e',
  is_published boolean not null default false,
  guide_type   text check (guide_type in ('location', 'route', 'geo')),
  author_name  text,
  author_bio   text,
  author_avatar text,
  created_at   timestamptz not null default now()
);

-- Migration: add guide type + author fields to existing tenants tables
alter table public.tenants
  add column if not exists guide_type   text check (guide_type in ('location', 'route', 'geo')),
  add column if not exists author_name  text,
  add column if not exists author_bio   text,
  add column if not exists author_avatar text;

create table if not exists public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  role      text not null check (role in ('owner', 'editor')),
  primary key (tenant_id, user_id)
);

create table if not exists public.locations (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references public.tenants(id) on delete cascade,
  name             text not null,
  type             text not null check (type in ('restaurant', 'beach', 'bar', 'viewpoint', 'activity', 'shop', 'cafe', 'hotel')),
  description      text,
  short_description text,
  lat              double precision not null,
  lng              double precision not null,
  address          text,
  neighbourhood    text,
  tags             text[] not null default '{}',
  price_level      int check (price_level between 1 and 4),
  opening_hours    jsonb,
  website          text,
  phone            text,
  audio_url        text,
  featured         boolean not null default false,
  is_published     boolean not null default true,
  sequence         int,
  unlock_method    text not null default 'visible' check (unlock_method in ('visible', 'scan', 'proximity')),
  show_hours       boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.location_images (
  id          uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  url         text not null,
  alt         text not null default '',
  sort_order  int not null default 0
);

create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  author      text not null,
  rating      int not null check (rating between 1 and 5),
  body        text not null,
  source      text not null default 'editorial' check (source in ('editorial', 'imported')),
  created_at  timestamptz not null default now()
);

create table if not exists public.favourites (
  user_id     uuid not null references auth.users(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, location_id)
);

create table if not exists public.itineraries (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete set null,
  session_id  text,
  prompt      text not null,
  date        date,
  stops       jsonb not null default '[]',
  travel_mode text not null default 'walking',
  summary     text not null default '',
  share_slug  text unique not null default encode(gen_random_bytes(6), 'hex'),
  created_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------

create index if not exists idx_locations_tenant_id on public.locations(tenant_id);
create index if not exists idx_locations_type on public.locations(type);
create index if not exists idx_location_images_location_id on public.location_images(location_id);
create index if not exists idx_reviews_location_id on public.reviews(location_id);
create index if not exists idx_favourites_user_id on public.favourites(user_id);
create index if not exists idx_itineraries_share_slug on public.itineraries(share_slug);
create index if not exists idx_itineraries_user_id on public.itineraries(user_id);

-- Auto-update updated_at
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists locations_updated_at on public.locations;
create trigger locations_updated_at
  before update on public.locations
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;
alter table public.locations enable row level security;
alter table public.location_images enable row level security;
alter table public.reviews enable row level security;
alter table public.favourites enable row level security;
alter table public.itineraries enable row level security;

-- Security definer helper — bypasses RLS to avoid recursive policy evaluation
create or replace function public.is_tenant_owner(tid uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.tenant_members
    where tenant_id = tid
      and user_id = auth.uid()
      and role = 'owner'
  );
$$;

-- Policies are wrapped in DO blocks so the full schema can be re-run safely.

-- Tenants
do $$ begin
  create policy "tenants_public_read" on public.tenants
    for select using (is_published = true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "tenants_owner_all" on public.tenants
    for all using (public.is_tenant_owner(id));
exception when duplicate_object then null; end $$;

-- Tenant members
do $$ begin
  create policy "tenant_members_read" on public.tenant_members
    for select using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "tenant_members_owner_manage" on public.tenant_members
    for all using (public.is_tenant_owner(tenant_id));
exception when duplicate_object then null; end $$;

-- Locations
do $$ begin
  create policy "locations_public_read" on public.locations
    for select using (is_published = true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "locations_member_write" on public.locations
    for all using (
      exists (
        select 1 from public.tenant_members
        where tenant_id = locations.tenant_id
          and user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;

-- Location images
do $$ begin
  create policy "location_images_public_read" on public.location_images
    for select using (
      exists (
        select 1 from public.locations l
        where l.id = location_images.location_id and l.is_published = true
      )
    );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "location_images_member_write" on public.location_images
    for all using (
      exists (
        select 1 from public.locations l
        join public.tenant_members tm on tm.tenant_id = l.tenant_id
        where l.id = location_images.location_id
          and tm.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;

-- Reviews
do $$ begin
  create policy "reviews_public_read" on public.reviews
    for select using (
      exists (
        select 1 from public.locations l
        where l.id = reviews.location_id and l.is_published = true
      )
    );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "reviews_member_write" on public.reviews
    for all using (
      exists (
        select 1 from public.locations l
        join public.tenant_members tm on tm.tenant_id = l.tenant_id
        where l.id = reviews.location_id
          and tm.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;

-- Favourites
do $$ begin
  create policy "favourites_owner" on public.favourites
    for all using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

-- Itineraries
do $$ begin
  create policy "itineraries_public_read" on public.itineraries
    for select using (
      share_slug is not null
      or user_id = auth.uid()
      or session_id is not null
    );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "itineraries_insert_anon" on public.itineraries
    for insert with check (true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "itineraries_owner_update" on public.itineraries
    for update using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

-- ============================================================================
-- Profiles — role-based accounts
-- ============================================================================

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'user' check (role in ('admin', 'user', 'local')),
  email      text,
  full_name  text,
  created_at timestamptz not null default now()
);

-- Auto-create profile on signup and keep email in sync
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Security-definer helper — bypasses RLS, safe from recursion
create or replace function public.get_my_role()
returns text language sql security definer stable as $$
  select role from public.profiles where id = auth.uid();
$$;

alter table public.profiles enable row level security;

do $$ begin
  create policy "profiles_read" on public.profiles
    for select using (id = auth.uid() or public.get_my_role() = 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "profiles_admin_all" on public.profiles
    for all using (public.get_my_role() = 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "profiles_own_update" on public.profiles
    for update using (id = auth.uid())
    with check (role = (select role from public.profiles where id = auth.uid()));
exception when duplicate_object then null; end $$;
