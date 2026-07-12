# Yonda — Data Architecture

Owner: Engineering · Status: **Living document** · Last updated: guide-taxonomy finalization

This document is the source of truth for how Yonda's core entities are modeled. When the shape of `tenants`, `locations`, or the guide taxonomy changes, this file changes first — code follows it, not the other way around.

---

## 1. Core entities (overview)

| Entity | Table | Represents |
|---|---|---|
| Guide | `tenants` | A purchasable product authored by a local — the unit of sale. |
| Stop | `locations` | A single map-pinned point inside a guide (a café, a viewpoint, a challenge site). |
| Stop media | `location_images` | Photos attached to a stop. |
| Purchase | `purchases` | The ledger record of a guide sale and its split (author / project / platform). |
| Community Project | `community_projects` | The cause a guide's 10% funds. |

`tenants.guide_type` is the field this document is primarily about: it determines **what kind of product a guide is** and therefore what UI shell, content rules, and stop fields apply to it.

---

## 2. Guide Type Taxonomy — FINALIZED

Three guide types. This replaces the previous four-type model (`venue`, `route`, `geo`, `visual`).

### 2.1 Mapping from the old model

| Old enum value(s) | New enum value | New display name |
|---|---|---|
| `venue` + `visual` | `location` | **Location Guide** |
| `route` | `route` | **Route Guide** |
| `geo` | `geo` *(enum unchanged)* | **Activity Guide** |

**Design decision:** the `geo` enum value is **kept as-is** and only its user-facing label changes to "Activity." This avoids a data migration on existing rows (no `UPDATE` needed for that type) while giving product and marketing the name they want. `venue` and `visual` **do** require a data migration since they're consolidating into a new value, `location` (see §5).

If a future engineer asks "why does the activity guide's enum say `geo`?" — this is why. Do not silently rename the enum without updating this table, the migration note in §5, and `GUIDE_TYPE_INFO` together.

### 2.2 Type definitions

#### `location` — Location Guide
> A curated collection of map-pinned recommendations. Foodie stops, pub crawls, local viewpoints, photo spots.

- **Supersedes:** the old Venue Guide (curated spot list) and Visual Guide (QR/landmark-triggered content) — both were "a set of pinned places," differing only in *how* content unlocked. That distinction is now a per-stop property, not a guide-level type (see §3).
- **Stop ordering:** none — stops are browsed freely on the map, not sequenced.
- **Primary interaction:** browse pins → tap → view content. Optionally scan a QR/landmark at the stop to reveal bonus content (inherits the old Visual behavior as a stop-level feature, not a separate guide type).
- **Required stop fields:** `name`, `lat`, `lng`, `short_description`. Optional: `location_images`, `audio_url`, `opening_hours`.

#### `route` — Route Guide
> A linear path or trail, optimized for sequential waypoints, geo-unlocks, and audio/video content.

- **Unchanged in spirit** from the current Route Guide, but explicitly absorbs the "content unlocks as you approach" mechanic that used to live under the old Geo Guide, since on a route that mechanic is inherently sequential (unlock stop 3 only after stop 2).
- **Stop ordering:** required — stops have an explicit sequence (currently implied by row order / `featured`; see §5 for the schema gap this exposes).
- **Primary interaction:** follow turn-by-turn from stop to stop; content and audio/video unlock on proximity to the *next* stop in sequence.
- **Required stop fields:** `name`, `lat`, `lng`, `short_description`, sequence position. Strongly recommended: `audio_url` (the route's narration is a core feature).

#### `geo` — Activity Guide
> An interactive guide based on challenges, trivia, and unlockable success payloads.

- **This is a new behavior, not a relabel.** The old Geo Guide ("content unlocks as you explore") is now folded into `route` (proximity-unlock is a route mechanic) and `location` (a stop can be QR/landmark-gated). What's left under this enum value is genuinely new: **gamified** content — a challenge or trivia question per stop, with a defined "success payload" (a reward: a discount code, a hidden stop, a piece of lore) unlocked on completion.
- **Stop ordering:** optional — some activities are sequential (a scavenger hunt), others aren't (a trivia set you can complete in any order).
- **Primary interaction:** arrive at / open a stop → attempt a challenge (trivia question, photo challenge, physical task) → on success, receive the payload.
- **Required stop fields (new):** the current `locations` table has **no fields for this** — see §4, this is the schema gap that needs the most new work.

### 2.3 Naming collision — flag for engineering

`locations.type` (the POI category enum: `restaurant | beach | bar | viewpoint | activity | shop | cafe | hotel`) already contains the value `'activity'`. That is a **different concept** from `tenants.guide_type = 'geo'` (labeled "Activity Guide"). A stop of `locations.type = 'activity'` (e.g., "zipline") can appear inside *any* guide type, including a Location Guide — it has nothing to do with whether the parent guide is an Activity Guide.

**Do not conflate these in code, copy, or analytics queries.** Recommend renaming `locations.type`'s `'activity'` value to something more specific (`'excursion'` or `'experience'`) in a follow-up migration to remove the ambiguity at the source. Until then, always qualify which one you mean in code comments and PR descriptions.

---

## 3. Stop-level unlock behavior (cross-cutting, not a guide type)

Two mechanics that used to be guide types are now **properties a stop can carry inside any guide**:

| Mechanic | Old model | New model |
|---|---|---|
| QR / landmark scan reveals content | Guide type `visual` | Stop-level flag, e.g. `locations.unlock_method = 'scan'` |
| Proximity reveals content | Guide type `geo` (old sense) | Stop-level flag on `route` guides, e.g. `locations.unlock_method = 'proximity'` |

This is a deliberate architectural simplification: **guide type answers "what is this product," stop-level fields answer "how does this specific stop behave."** It lets an author mix a QR-gated stop and a plain always-visible stop in the same Location Guide, which the old model couldn't express.

---

## 4. Schema changes required

```sql
-- 1. Consolidate venue + visual → location
update public.tenants set guide_type = 'location' where guide_type in ('venue', 'visual');

alter table public.tenants drop constraint if exists tenants_guide_type_check;
alter table public.tenants add constraint tenants_guide_type_check
  check (guide_type in ('location', 'route', 'geo'));

-- 2. Stop sequencing, needed for route guides
alter table public.locations add column if not exists sequence int;

-- 3. Stop unlock behavior, needed for location + route guides
alter table public.locations add column if not exists unlock_method
  text not null default 'visible' check (unlock_method in ('visible', 'scan', 'proximity'));

-- 4. Activity-guide challenge model (new — no prior art in schema)
create table if not exists public.location_challenges (
  id            uuid primary key default gen_random_uuid(),
  location_id   uuid not null references public.locations(id) on delete cascade,
  kind          text not null check (kind in ('trivia', 'photo', 'physical')),
  prompt        text not null,
  answer        text,                    -- for 'trivia'; null for photo/physical (manual/AI review)
  success_payload jsonb not null,        -- { type: 'discount'|'unlock'|'lore', ... }
  created_at    timestamptz not null default now()
);
```

`types/database.ts`, `GUIDE_TYPE_INFO` in `app/GuideDetail.tsx`, and every `'venue' | 'route' | 'geo' | 'visual'` union in the codebase need to shrink to `'location' | 'route' | 'geo'` in lockstep with the migration above — see §6.

---

## 5. Data migration plan

Run in this order, on a maintenance window (writes to `tenants`):

1. Ship code that reads `location` as valid (dual-write period not needed — this is a read-mostly field).
2. Run the `update ... set guide_type = 'location' ...` migration in §4.
3. Deploy the constraint tightening (`tenants_guide_type_check`).
4. Update seed files (`supabase/setup.sql`, `supabase/seed-extra.sql`) so fresh environments seed the new taxonomy directly — no seeded row should ever be created as `venue` or `visual` again.
5. Backfill `locations.sequence` for existing `route` guides (currently sequence is implied by insertion order — this makes it explicit and queryable).

No migration is needed for existing `geo` rows — they keep their enum value; only the label and downstream feature set change.

---

## 6. Code touchpoints (non-exhaustive — verify at implementation time)

| File | What changes |
|---|---|
| `types/database.ts` | `guide_type` union: `'location' \| 'route' \| 'geo'` |
| `app/GuideDetail.tsx` | `GUIDE_TYPE_INFO` — replace `venue`/`visual` entries with one `location` entry; relabel `geo` to "Activity Guide" + new tagline/features/icon |
| `app/TypeFilterBar.tsx` | Reads `GUIDE_TYPE_INFO` — no structural change needed once the config above is fixed, but verify filter chip labels render "Location / Route / Activity" |
| `app/GuideCard.tsx`, `app/ResultsMap.tsx`, `app/Landing.tsx` | Any hardcoded type-icon logic (should already delegate to `getTypeInfo()` — confirm no stale `venue`/`visual` branches remain) |
| `app/local/page.tsx` | `guideTypeBadgeClass` map keyed by old enum — update keys |
| `supabase/setup.sql`, `supabase/schema.sql`, `supabase/seed-extra.sql` | Constraint + seed data per §4/§5 |

---

## 7. Open questions for product

1. **Activity payload UX** — does a "success payload" ever grant something purchasable (e.g., a discount on a *different* guide)? If so it needs a `purchases`-adjacent redemption model, not just a JSON blob.
2. **Mixed-mechanic guides** — can a single guide mix Route sequencing with Activity challenges at individual stops (e.g., a walking trail with one trivia stop)? The stop-level model in §3 technically allows this; product should confirm it's desired before we build UI for it.
3. **`locations.type = 'activity'` rename** — approve the follow-up migration flagged in §2.3 before it causes a support/analytics confusion incident.
