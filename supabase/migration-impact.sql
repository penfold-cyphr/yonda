-- ============================================================================
-- Migration: impact layer (Phase 1–2 foundations)
-- Run in the Supabase SQL editor AFTER setup.sql.
-- Adds: community projects, purchases ledger, destination/cause metadata,
-- and reserves the new route slugs.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Community projects — one per destination, funded by 10% of every sale
-- ----------------------------------------------------------------------------

create table if not exists public.community_projects (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  name         text not null,
  destination  text not null,
  description  text,
  photo        text,
  raised_cents bigint not null default 0,
  currency     text not null default 'GBP',
  created_at   timestamptz not null default now()
);

create table if not exists public.project_updates (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.community_projects(id) on delete cascade,
  title      text not null,
  body       text not null,
  photo      text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Purchases ledger — the auditable record every impact number derives from
-- ----------------------------------------------------------------------------

create table if not exists public.purchases (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references public.tenants(id) on delete cascade,
  user_id        uuid references auth.users(id) on delete set null,
  email          text,
  total_cents    int not null,
  author_cents   int not null,
  project_cents  int not null,
  platform_cents int not null,
  roundup_cents  int not null default 0,
  currency       text not null default 'GBP',
  project_id     uuid references public.community_projects(id) on delete set null,
  status         text not null default 'test' check (status in ('test', 'paid', 'refunded')),
  stripe_payment_intent text,
  created_at     timestamptz not null default now()
);

create index if not exists idx_purchases_tenant_id on public.purchases(tenant_id);
create index if not exists idx_purchases_user_id on public.purchases(user_id);
create index if not exists idx_purchases_project_id on public.purchases(project_id);

-- ----------------------------------------------------------------------------
-- Tenant metadata for discovery + impact
-- ----------------------------------------------------------------------------

alter table public.tenants
  add column if not exists destination          text,
  add column if not exists causes               text[] not null default '{}',
  add column if not exists quick_facts          jsonb,
  add column if not exists author_video         text,
  add column if not exists community_project_id uuid references public.community_projects(id) on delete set null;

-- Reserve the new route slugs
alter table public.tenants drop constraint if exists tenants_slug_not_reserved;
alter table public.tenants add constraint tenants_slug_not_reserved check (
  slug not in (
    'account', 'admin', 'api', 'auth', 'local', 'trips', 'plan', 'itinerary',
    'location', 'checkout', 'projects', 'impact', 'destinations', 'd', 'authors', 'g'
  )
);

-- ----------------------------------------------------------------------------
-- RLS
-- ----------------------------------------------------------------------------

alter table public.community_projects enable row level security;
alter table public.project_updates enable row level security;
alter table public.purchases enable row level security;

do $$ begin
  create policy "projects_public_read" on public.community_projects for select using (true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "project_updates_public_read" on public.project_updates for select using (true);
exception when duplicate_object then null; end $$;

-- Purchases: owners read their own; inserts go through the service role only.
do $$ begin
  create policy "purchases_owner_read" on public.purchases for select using (user_id = auth.uid());
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- Seed: one project per destination + tenant links
-- ----------------------------------------------------------------------------

insert into public.community_projects (id, slug, name, destination, description, photo, currency)
values
  (
    'c0111111-0000-0000-0000-000000000001',
    'barbados-reef-restoration',
    'Carlisle Bay Reef Restoration',
    'barbados',
    'Community-run coral nursery replanting the reef that shelters Carlisle Bay — run by local dive crews and marine science students from UWI.',
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80',
    'GBP'
  ),
  (
    'c0111111-0000-0000-0000-000000000002',
    'hackney-mural-fund',
    'Hackney Youth Mural Fund',
    'london',
    'Pays young East London artists a fair day rate to paint commissioned walls — turning tag spots into first commissions.',
    'https://images.unsplash.com/photo-1540678931042-41a977082abf?w=1200&q=80',
    'GBP'
  ),
  (
    'c0111111-0000-0000-0000-000000000003',
    'bronx-beats-program',
    'Bronx Beats After-School Program',
    'new-york',
    'DJ and production classes in South Bronx community centres, taught by working DJs — equipment and tutor fees funded per term.',
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&q=80',
    'USD'
  )
on conflict (id) do nothing;

update public.tenants set
  destination = 'barbados',
  community_project_id = 'c0111111-0000-0000-0000-000000000001'
where slug in ('barbados', 'speightstown-food', 'east-coast-hiking', 'cropover');

update public.tenants set
  destination = 'london',
  community_project_id = 'c0111111-0000-0000-0000-000000000002',
  causes = array['heritage','youth']
where slug = 'shoreditch-graffiti';

update public.tenants set
  destination = 'new-york',
  community_project_id = 'c0111111-0000-0000-0000-000000000003',
  causes = array['youth','culture']
where slug = 'nyc-hiphop';
