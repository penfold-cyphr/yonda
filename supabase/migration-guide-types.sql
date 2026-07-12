-- ============================================================================
-- Migration: finalized 3-type guide taxonomy (location / route / geo)
-- Run in the Supabase SQL editor AFTER setup.sql and migration-impact.sql.
-- See docs/DATA_ARCHITECTURE.md for the full rationale.
--
-- Summary:
--   venue + visual  -> location   (data migration required)
--   route           -> route      (unchanged)
--   geo             -> geo        (unchanged enum value; label becomes
--                                  "Activity Guide" in application code only)
-- ============================================================================

-- 1. Drop the old 4-value constraint FIRST — it would otherwise reject the
--    'location' writes in step 2 below (the old check doesn't allow it yet).
alter table public.tenants drop constraint if exists tenants_guide_type_check;

-- 2. Consolidate venue + visual into location
update public.tenants set guide_type = 'location' where guide_type in ('venue', 'visual');

-- 3. Now apply the tightened 3-value constraint
alter table public.tenants add constraint tenants_guide_type_check
  check (guide_type in ('location', 'route', 'geo'));

-- 4. Stop sequencing — required for route guides, optional elsewhere
alter table public.locations add column if not exists sequence int;

-- 5. Stop-level unlock behavior — replaces the old visual/geo guide-type
--    distinction with a per-stop property usable inside any guide type
--    (see docs/DATA_ARCHITECTURE.md §3)
alter table public.locations add column if not exists unlock_method
  text not null default 'visible' check (unlock_method in ('visible', 'scan', 'proximity'));

-- 6. Activity-guide challenge model — new content type backing the
--    'geo' / "Activity Guide" experience (challenges, trivia, rewards)
create table if not exists public.location_challenges (
  id              uuid primary key default gen_random_uuid(),
  location_id     uuid not null references public.locations(id) on delete cascade,
  kind            text not null check (kind in ('trivia', 'photo', 'physical')),
  prompt          text not null,
  answer          text,
  success_payload jsonb not null default '{}',
  created_at      timestamptz not null default now()
);

create index if not exists idx_location_challenges_location_id
  on public.location_challenges(location_id);

alter table public.location_challenges enable row level security;

do $$ begin
  create policy "location_challenges_public_read" on public.location_challenges
    for select using (
      exists (
        select 1 from public.locations l
        where l.id = location_challenges.location_id and l.is_published = true
      )
    );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "location_challenges_member_write" on public.location_challenges
    for all using (
      exists (
        select 1 from public.locations l
        join public.tenant_members tm on tm.tenant_id = l.tenant_id
        where l.id = location_challenges.location_id and tm.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;
