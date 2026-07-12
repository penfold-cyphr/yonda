-- ============================================================================
-- Migration: Route Guide UX support
-- Run in the Supabase SQL editor AFTER migration-guide-types.sql.
--
--   - show_hours: admin-controlled visibility of the opening-hours block on
--     a stop's detail page. Many stops (viewpoints, beaches) have trivial
--     "open every day" hours that are just noise — this makes showing them
--     an explicit editorial choice rather than automatic.
--
-- `sequence` and `unlock_method` (stop ordering + proximity unlock) were
-- already added by migration-guide-types.sql.
-- ============================================================================

alter table public.locations add column if not exists show_hours boolean not null default false;

-- Preserve currently-visible hours for existing rows that already carry
-- opening_hours data — new rows default to hidden until an admin opts in.
update public.locations set show_hours = true where opening_hours is not null;
