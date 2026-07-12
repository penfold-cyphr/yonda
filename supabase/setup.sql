-- ============================================================================
-- Yonda — Fresh database setup (schema + content)
-- Run ONCE in the SQL editor of a NEW Supabase project.
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";
create extension if not exists "unaccent";

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

create table public.tenants (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  name          text not null,
  description   text,
  hero_image    text,
  default_lat   double precision not null default 0,
  default_lng   double precision not null default 0,
  default_zoom  int not null default 12,
  map_style     text default 'mapbox://styles/mapbox/streets-v12',
  brand_color   text default '#92400e',
  is_published  boolean not null default false,
  guide_type    text check (guide_type in ('location', 'route', 'geo')),
  author_name   text,
  author_bio    text,
  author_avatar text,
  -- What the traveler pays the local author. 0 = free.
  price_cents   int not null default 0 check (price_cents >= 0),
  currency      text not null default 'GBP',
  created_at    timestamptz not null default now(),
  -- Tenant slugs share the URL root with app routes — keep them out.
  constraint tenants_slug_not_reserved check (
    slug not in ('account', 'admin', 'api', 'auth', 'local', 'trips', 'plan', 'itinerary', 'location')
  ),
  constraint tenants_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  role      text not null check (role in ('owner', 'editor')),
  primary key (tenant_id, user_id)
);

create table public.locations (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references public.tenants(id) on delete cascade,
  name              text not null,
  type              text not null check (type in ('restaurant', 'beach', 'bar', 'viewpoint', 'activity', 'shop', 'cafe', 'hotel')),
  description       text,
  short_description text,
  lat               double precision not null,
  lng               double precision not null,
  address           text,
  neighbourhood     text,
  tags              text[] not null default '{}',
  price_level       int check (price_level between 1 and 4),
  opening_hours     jsonb,
  website           text,
  phone             text,
  audio_url         text,
  featured          boolean not null default false,
  is_published      boolean not null default true,
  -- Route Guide UX: stop order, proximity-unlock behavior, and admin-gated
  -- opening-hours visibility (see docs/DATA_ARCHITECTURE.md §3)
  sequence          int,
  unlock_method     text not null default 'visible' check (unlock_method in ('visible', 'scan', 'proximity')),
  show_hours        boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.location_images (
  id          uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  url         text not null,
  alt         text not null default '',
  sort_order  int not null default 0
);

create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  author      text not null,
  rating      int not null check (rating between 1 and 5),
  body        text not null,
  source      text not null default 'editorial' check (source in ('editorial', 'imported')),
  created_at  timestamptz not null default now()
);

create table public.favourites (
  user_id     uuid not null references auth.users(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, location_id)
);

create table public.itineraries (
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

create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'user' check (role in ('admin', 'user', 'local')),
  email      text,
  full_name  text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------

create index idx_locations_tenant_id on public.locations(tenant_id);
create index idx_locations_type on public.locations(type);
create index idx_location_images_location_id on public.location_images(location_id);
create index idx_reviews_location_id on public.reviews(location_id);
create index idx_favourites_user_id on public.favourites(user_id);
create index idx_itineraries_share_slug on public.itineraries(share_slug);
create index idx_itineraries_user_id on public.itineraries(user_id);

-- ----------------------------------------------------------------------------
-- Triggers
-- ----------------------------------------------------------------------------

create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger locations_updated_at
  before update on public.locations
  for each row execute function public.handle_updated_at();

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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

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
alter table public.profiles enable row level security;

-- Security-definer helpers — bypass RLS to avoid recursive policy evaluation
create or replace function public.is_tenant_owner(tid uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.tenant_members
    where tenant_id = tid and user_id = auth.uid() and role = 'owner'
  );
$$;

create or replace function public.get_my_role()
returns text language sql security definer stable as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Tenants
create policy "tenants_public_read" on public.tenants
  for select using (is_published = true);
create policy "tenants_owner_all" on public.tenants
  for all using (public.is_tenant_owner(id));
create policy "tenants_admin_all" on public.tenants
  for all using (public.get_my_role() = 'admin');

-- Tenant members
create policy "tenant_members_read" on public.tenant_members
  for select using (user_id = auth.uid());
create policy "tenant_members_owner_manage" on public.tenant_members
  for all using (public.is_tenant_owner(tenant_id));

-- Locations
create policy "locations_public_read" on public.locations
  for select using (is_published = true);
create policy "locations_member_write" on public.locations
  for all using (
    exists (
      select 1 from public.tenant_members
      where tenant_id = locations.tenant_id and user_id = auth.uid()
    )
  );

-- Location images
create policy "location_images_public_read" on public.location_images
  for select using (
    exists (
      select 1 from public.locations l
      where l.id = location_images.location_id and l.is_published = true
    )
  );
create policy "location_images_member_write" on public.location_images
  for all using (
    exists (
      select 1 from public.locations l
      join public.tenant_members tm on tm.tenant_id = l.tenant_id
      where l.id = location_images.location_id and tm.user_id = auth.uid()
    )
  );

-- Reviews
create policy "reviews_public_read" on public.reviews
  for select using (
    exists (
      select 1 from public.locations l
      where l.id = reviews.location_id and l.is_published = true
    )
  );
create policy "reviews_member_write" on public.reviews
  for all using (
    exists (
      select 1 from public.locations l
      join public.tenant_members tm on tm.tenant_id = l.tenant_id
      where l.id = reviews.location_id and tm.user_id = auth.uid()
    )
  );

-- Favourites
create policy "favourites_owner" on public.favourites
  for all using (user_id = auth.uid());

-- Itineraries
create policy "itineraries_public_read" on public.itineraries
  for select using (
    share_slug is not null or user_id = auth.uid() or session_id is not null
  );
create policy "itineraries_insert_anon" on public.itineraries
  for insert with check (true);
create policy "itineraries_owner_update" on public.itineraries
  for update using (user_id = auth.uid());

-- Profiles
create policy "profiles_read" on public.profiles
  for select using (id = auth.uid() or public.get_my_role() = 'admin');
create policy "profiles_admin_all" on public.profiles
  for all using (public.get_my_role() = 'admin');
create policy "profiles_own_update" on public.profiles
  for update using (id = auth.uid())
  with check (role = (select role from public.profiles where id = auth.uid()));

-- ============================================================================
-- Content
-- ============================================================================

insert into public.tenants
  (id, slug, name, description, hero_image, default_lat, default_lng, default_zoom, brand_color, is_published, guide_type, author_name, author_bio, price_cents, currency)
values
  (
    'a1b2c3d4-0000-0000-0000-000000000001',
    'barbados',
    'Barbados',
    'The real Barbados — pink-sand beaches, rum shops, proper fish cutters, and the places visitors rarely find.',
    'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=1200&q=80',
    13.1939, -59.5432, 11, '#92400e', true,
    'location',
    'Marcus Reid',
    'Barbadian travel writer and rum shop regular. Born in St. Philip, now based in Bridgetown.',
    900, 'GBP'
  ),
  (
    'a1b2c3d4-0000-0000-0000-000000000002',
    'speightstown-food',
    'Foodie Tour of Speightstown',
    'The north''s fishing town has the best-kept food secret on the island — fresh catch, Georgian delis, and rum bars on stilts over the water.',
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80',
    13.2518, -59.6413, 14, '#92400e', true,
    'route',
    'Alicia Brathwaite',
    'Food writer and founder of Taste Barbados. Has eaten at every rum shop on the west coast — twice.',
    600, 'GBP'
  ),
  (
    'a1b2c3d4-0000-0000-0000-000000000003',
    'east-coast-hiking',
    'Hiking the East Coast',
    'The Atlantic side of Barbados — cliff walks, empty beaches, ancient forest, and pottery villages that tourists never reach.',
    'https://images.unsplash.com/photo-1551632811-561732d1e306?w=1200&q=80',
    13.2000, -59.5300, 11, '#92400e', true,
    'route',
    'Jerome Springer',
    'Trail runner and nature guide. Has mapped every walkable path on the Atlantic coast over the past decade.',
    750, 'GBP'
  ),
  (
    'a1b2c3d4-0000-0000-0000-000000000004',
    'cropover',
    'On the Road for Cropover',
    'Barbados''s carnival season runs from May to Kadooment Day in August — calypso finals, 4am paint jams, and 40,000 people in costume on Spring Garden.',
    'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80',
    13.1100, -59.6200, 13, '#92400e', true,
    'location',
    'Nia Alleyne',
    'Culture journalist and Cropover veteran. Covered every Kadooment Day since 2008 for the Nation newspaper.',
    500, 'GBP'
  );

-- ----------------------------------------------------------------------------
-- Locations — Barbados (location guide)
-- ----------------------------------------------------------------------------

insert into public.locations
  (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, opening_hours, sequence, show_hours)
values
  (
    '10c00001-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Crane Beach', 'beach',
    'Pink coral sand, Atlantic surf, and a clifftop view that earns the trip.',
    'On the south-east coast where the Atlantic meets the Caribbean, Crane Beach has been drawing visitors since the 1800s. The pink tinge comes from crushed coral. Waves here are real — good for bodysurfing, not for toddlers. The clifftop above offers one of the best views on the island.',
    13.0939, -59.4469, 'Crane, St Philip', 'St Philip',
    array['beach','atlantic','swimming','bodysurfing','views'], 1, true,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    null, false
  ),
  (
    '10c00002-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Oistins Fish Fry', 'activity',
    'Friday night at Oistins is the island''s best evening — grilled mahi-mahi, Banks beer, and dancing in the street.',
    'Every Friday and Saturday night, the fishing village of Oistins transforms into an outdoor party. Vendors grill fresh catch — mahi-mahi, flying fish, shrimp — to order at communal tables. Go hungry, arrive by 8pm.',
    13.0672, -59.5432, 'Oistins, Christ Church', 'Oistins',
    array['food','fish','nightlife','local','friday'], 2, true,
    '{"friday":"17:00-23:00","saturday":"17:00-23:00"}',
    null, true
  ),
  (
    '10c00003-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Cuz''s Fish Shack', 'restaurant',
    'The definitive fish cutter — one shack, one grill, and a queue of people who know.',
    'A cutter is a salt-bread sandwich, and Cuz''s marlin cutter with cheese is the island''s most argued-about lunch. The shack sits behind Pebbles Beach. Cash only, expect a wait at noon, worth every minute.',
    13.0778, -59.6103, 'Pebbles Beach, Bay Street, Bridgetown', 'Garrison',
    array['food','cutter','fish','lunch','cheap-eats'], 1, true,
    '{"monday":"10:00-15:30","tuesday":"10:00-15:30","wednesday":"10:00-15:30","thursday":"10:00-15:30","friday":"10:00-15:30"}',
    null, true
  ),
  (
    '10c00004-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'John Moore Bar', 'bar',
    'A west-coast rum shop on the water where fishermen, bankers, and everyone in between share the counter.',
    'The rum shop is Barbados''s living room, and John Moore''s in Weston is the classic — a blue-painted shack on the beach road pouring Cockspur and Mount Gay to a genuinely mixed crowd. Order a bottle, a bowl of ice, and settle in.',
    13.2258, -59.6394, 'Weston, St James', 'Weston',
    array['rum','bar','local','sunset','west-coast'], 1, false,
    '{"monday":"10:00-22:00","tuesday":"10:00-22:00","wednesday":"10:00-22:00","thursday":"10:00-22:00","friday":"10:00-23:00","saturday":"10:00-23:00","sunday":"10:00-22:00"}',
    null, true
  ),
  (
    '10c00005-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Hunte''s Gardens', 'activity',
    'A jungle gully transformed into the most extraordinary garden in the Caribbean, with classical music floating through the palms.',
    'Anthony Hunte planted a sink-hole gully in the island''s centre and created something between a botanical garden and an opera set. Paths spiral down through giant palms while Maria Callas plays from hidden speakers.',
    13.1846, -59.5568, 'Castle Grant, St Joseph', 'St Joseph',
    array['garden','nature','quiet','inland'], 2, false,
    '{"monday":"09:00-16:00","tuesday":"09:00-16:00","wednesday":"09:00-16:00","thursday":"09:00-16:00","friday":"09:00-16:00","saturday":"09:00-16:00","sunday":"09:00-16:00"}',
    null, true
  ),
  (
    '10c00006-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Cherry Tree Hill', 'viewpoint',
    'The whole Atlantic coast unrolls below you through a tunnel of mahogany trees.',
    'The road from St Nicholas Abbey climbs through a mahogany avenue and suddenly opens onto the entire Scotland District — cliffs, palms, and the Atlantic to the horizon. Come in late afternoon when the light goes gold.',
    13.2569, -59.5842, 'Cherry Tree Hill, St Andrew', 'Scotland District',
    array['viewpoint','photo','drive','sunset'], 1, false,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    null, false
  );

-- ----------------------------------------------------------------------------
-- Locations — Foodie Tour of Speightstown (route guide, in walking order)
-- ----------------------------------------------------------------------------

insert into public.locations
  (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, opening_hours, sequence, show_hours)
values
  (
    '20c00001-0000-0000-0000-000000000002',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'Speightstown Fish Market', 'shop',
    'Start here at 8am — boats unloading tuna and flying fish straight onto the scales.',
    'The town''s working fish market is the anchor of the route. Watch the morning catch come in, and if you''re self-catering, buy here: the vendors will bone and bag flying fish while you wait.',
    13.2521, -59.6440, 'Church Street, Speightstown', 'Speightstown',
    array['market','fish','morning','local'], 1, true,
    '{"monday":"07:00-16:00","tuesday":"07:00-16:00","wednesday":"07:00-16:00","thursday":"07:00-16:00","friday":"07:00-17:00","saturday":"07:00-13:00"}',
    1, true
  ),
  (
    '20c00002-0000-0000-0000-000000000002',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'Delish Café', 'cafe',
    'Georgian townhouse café doing cou-cou Thursdays and the best coconut bread in the north.',
    'Second stop, one street back from the waterfront. The building is 18th-century; the menu is pure Bajan home cooking. Thursday is cou-cou and flying fish day — arrive before noon or it''s gone.',
    13.2513, -59.6431, 'Queen Street, Speightstown', 'Speightstown',
    array['cafe','breakfast','cou-cou','bajan'], 2, true,
    '{"monday":"08:00-15:00","tuesday":"08:00-15:00","wednesday":"08:00-15:00","thursday":"08:00-15:00","friday":"08:00-15:00","saturday":"08:00-14:00"}',
    2, true
  ),
  (
    '20c00003-0000-0000-0000-000000000002',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'Orange Street Grocer', 'restaurant',
    'Deli-café on the sand — sourdough pizza and cold white wine with your toes in the water.',
    'Third stop, on the beach at the north end of town. Half deli, half café, with tables that back straight onto the sand. The wood-fired pizzas and the deli counter make it the route''s long lunch.',
    13.2540, -59.6447, 'Orange Street, Speightstown', 'Speightstown',
    array['deli','pizza','beach','lunch','wine'], 3, false,
    '{"tuesday":"09:00-17:00","wednesday":"09:00-17:00","thursday":"09:00-17:00","friday":"09:00-21:00","saturday":"09:00-21:00","sunday":"09:00-16:00"}',
    3, true
  ),
  (
    '20c00004-0000-0000-0000-000000000002',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'Fisherman''s Pub', 'bar',
    'Finish on stilts over the water — rum punch, dominoes, and the sunset the west coast is famous for.',
    'The final stop is a Speightstown institution: a rum bar and canteen built out over the sea on wooden stilts. Buffet lunch by day, cold Banks and loud dominoes by evening. Stay for sunset.',
    13.2508, -59.6444, 'Queen Street, Speightstown', 'Speightstown',
    array['rum','bar','sunset','dominoes','local'], 1, true,
    '{"monday":"11:00-22:00","tuesday":"11:00-22:00","wednesday":"11:00-22:00","thursday":"11:00-22:00","friday":"11:00-23:00","saturday":"11:00-23:00"}',
    4, true
  );

-- ----------------------------------------------------------------------------
-- Locations — Hiking the East Coast (route guide, in walking order)
-- ----------------------------------------------------------------------------

insert into public.locations
  (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, opening_hours, sequence, show_hours)
values
  (
    '30c00001-0000-0000-0000-000000000003',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Bathsheba Rock', 'viewpoint',
    'The mushroom rock — the east coast''s postcard, carved by a thousand years of Atlantic swell.',
    'The giant coral boulder standing in the surf at Bathsheba is the image of the east coast. The pools around it (the Soup Bowl) host world-class surf. Swim only in the shallow rock pools at low tide — the currents are serious.',
    13.2126, -59.5261, 'Bathsheba, St Joseph', 'Bathsheba',
    array['viewpoint','surf','photo','atlantic'], 1, true,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    2, false
  ),
  (
    '30c00002-0000-0000-0000-000000000003',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Andromeda Botanic Gardens', 'activity',
    'Six acres of cliffside garden above Bathsheba — begonias, bearded fig trees, and sea views between the leaves.',
    'Created by horticulturist Iris Bannochie in 1954 on a cliff above the fishing village. The self-guided trail takes about an hour and the shade makes it the perfect midday pause on a coast walk.',
    13.2168, -59.5219, 'Bathsheba, St Joseph', 'Bathsheba',
    array['garden','shade','walk','nature'], 2, false,
    '{"monday":"09:00-16:30","tuesday":"09:00-16:30","wednesday":"09:00-16:30","thursday":"09:00-16:30","friday":"09:00-16:30","saturday":"09:00-16:30","sunday":"09:00-16:30"}',
    3, true
  ),
  (
    '30c00003-0000-0000-0000-000000000003',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Bath Beach', 'beach',
    'The east coast''s one safe swimming beach — a reef-protected lagoon with casuarina shade.',
    'Almost all of the Atlantic coast is unswimmable, which is what makes Bath special: an offshore reef creates a calm, protected pool. Picnic tables under the casuarinas, a beach bar at weekends, and rarely more than a handful of people.',
    13.1650, -59.4816, 'Bath, St John', 'St John',
    array['beach','swimming','safe','picnic','quiet'], 1, true,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    1, false
  ),
  (
    '30c00004-0000-0000-0000-000000000003',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Chalky Mount Potteries', 'shop',
    'A hilltop village where families have thrown pots from the local red clay for 300 years.',
    'The potters of Chalky Mount work the same red clay seam their ancestors did. Workshops are open to visitors — watch a monkey jar take shape on a kick wheel, then buy it fired a few days later. The walk up rewards you with a full Scotland District panorama.',
    13.2280, -59.5480, 'Chalky Mount, St Andrew', 'Scotland District',
    array['craft','pottery','village','views','history'], 2, false,
    '{"monday":"09:00-16:00","tuesday":"09:00-16:00","wednesday":"09:00-16:00","thursday":"09:00-16:00","friday":"09:00-16:00","saturday":"09:00-13:00"}',
    4, true
  );

-- ----------------------------------------------------------------------------
-- Locations — On the Road for Cropover (location guide)
-- ----------------------------------------------------------------------------

insert into public.locations
  (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, opening_hours, sequence, show_hours)
values
  (
    '40c00001-0000-0000-0000-000000000004',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'Spring Garden Highway', 'activity',
    'The Kadooment Day road — 40,000 masqueraders, 20 bands, and the biggest party in the eastern Caribbean.',
    'On the first Monday of August the highway closes and the bands roll from the National Stadium to Brighton Beach. Scan the guide markers along the route for the history of each band and the costumes passing you.',
    13.1189, -59.6265, 'Spring Garden Highway, St Michael', 'Bridgetown',
    array['carnival','kadooment','parade','music'], 1, true,
    '{"monday":"open"}',
    null, false
  ),
  (
    '40c00002-0000-0000-0000-000000000004',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'Pelican Village Craft Centre', 'shop',
    'Where the costume builders work year-round — wire benders, feather workers, and the island''s best souvenirs.',
    'Between Bridgetown and the port, this cluster of chattel-house workshops is where much of Cropover is physically made. Visit outside festival season to watch wire-bending demonstrations.',
    13.1042, -59.6272, 'Princess Alice Highway, Bridgetown', 'Bridgetown',
    array['craft','costume','shopping','workshop'], 2, false,
    '{"monday":"09:00-17:00","tuesday":"09:00-17:00","wednesday":"09:00-17:00","thursday":"09:00-17:00","friday":"09:00-17:00","saturday":"09:00-14:00"}',
    null, true
  ),
  (
    '40c00003-0000-0000-0000-000000000004',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'National Botanical Gardens Calypso Tents', 'activity',
    'July nights of live calypso — where the Pic-o-de-Crop crown is fought for verse by verse.',
    'Through July the calypso tents host the season''s song battles. Scan the QR at the entrance for profiles of the night''s performers and the history of every Pic-o-de-Crop monarch since 1958.',
    13.1150, -59.6050, 'Codrington, St Michael', 'St Michael',
    array['calypso','music','night','culture'], 2, true,
    '{"friday":"20:00-01:00","saturday":"20:00-01:00"}',
    null, true
  );

-- ----------------------------------------------------------------------------
-- Location images (Unsplash — allowed by next.config.ts remotePatterns)
-- ----------------------------------------------------------------------------

insert into public.location_images (location_id, url, alt, sort_order) values
  ('10c00001-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80', 'Crane Beach surf and pink sand', 0),
  ('10c00002-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200&q=80', 'Grilled fish at Oistins Fish Fry', 0),
  ('10c00003-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1521305916504-4a1121188589?w=1200&q=80', 'Fish cutter sandwich', 0),
  ('10c00004-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200&q=80', 'Rum bottles at John Moore Bar', 0),
  ('10c00005-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1200&q=80', 'Palms in Hunte''s Gardens', 0),
  ('10c00006-0000-0000-0000-000000000001', 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1200&q=80', 'View from Cherry Tree Hill', 0),
  ('20c00001-0000-0000-0000-000000000002', 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=1200&q=80', 'Fresh catch at the fish market', 0),
  ('20c00002-0000-0000-0000-000000000002', 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=80', 'Coffee at Delish Café', 0),
  ('20c00003-0000-0000-0000-000000000002', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&q=80', 'Wood-fired pizza at Orange Street Grocer', 0),
  ('20c00004-0000-0000-0000-000000000002', 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=1200&q=80', 'Sunset from Fisherman''s Pub', 0),
  ('30c00001-0000-0000-0000-000000000003', 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=1200&q=80', 'Bathsheba Rock in the surf', 0),
  ('30c00002-0000-0000-0000-000000000003', 'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=1200&q=80', 'Andromeda Botanic Gardens', 0),
  ('30c00003-0000-0000-0000-000000000003', 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1200&q=80', 'Calm water at Bath Beach', 0),
  ('30c00004-0000-0000-0000-000000000003', 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=1200&q=80', 'Pottery wheel at Chalky Mount', 0),
  ('40c00001-0000-0000-0000-000000000004', 'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80', 'Kadooment Day masqueraders', 0),
  ('40c00002-0000-0000-0000-000000000004', 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&q=80', 'Craft work at Pelican Village', 0),
  ('40c00003-0000-0000-0000-000000000004', 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1200&q=80', 'Calypso tent crowd at night', 0);

-- ----------------------------------------------------------------------------
-- Reviews
-- ----------------------------------------------------------------------------

insert into public.reviews (location_id, author, rating, body) values
  ('10c00001-0000-0000-0000-000000000001', 'Sarah M.', 5, 'Completely changed how I experienced the island. Worth the drive east.'),
  ('10c00002-0000-0000-0000-000000000001', 'James T.', 5, 'The mahi-mahi from Pat''s stall and a cold Banks — best Friday of the trip.'),
  ('10c00003-0000-0000-0000-000000000001', 'Priya K.', 5, 'Queued 20 minutes for the marlin cutter with cheese. Would queue 40.'),
  ('10c00004-0000-0000-0000-000000000001', 'Thomas B.', 4, 'Bought a bottle of Cockspur and watched the sun go down with the regulars.'),
  ('20c00002-0000-0000-0000-000000000002', 'Claudia R.', 5, 'The cou-cou on Thursday was unreal. Get there before noon.'),
  ('20c00004-0000-0000-0000-000000000002', 'David N.', 5, 'Rum punch on stilts over the water while dominoes slam behind you. Perfect.'),
  ('30c00001-0000-0000-0000-000000000003', 'Monique J.', 5, 'The geo unlock at the rock was a magical moment — felt like the guide was walking with me.'),
  ('30c00003-0000-0000-0000-000000000003', 'Leon F.', 4, 'Only place we could safely swim on the east coast, and we had it to ourselves.'),
  ('40c00001-0000-0000-0000-000000000004', 'Aisha W.', 5, 'Scanned the marker as the bands passed and got the story of every costume. My kids were obsessed.');

-- ============================================================================
-- After running this file, also run (in order):
--   1. migration-impact.sql  — community projects, purchases ledger, impact metadata
--   2. seed-extra.sql        — Shoreditch + NYC sample guides (optional)
--
-- After running:
-- 1. Create your account via the app's magic-link login, then promote it:
--      update public.profiles set role = 'admin' where email = 'you@example.com';
-- 2. To give a local author edit rights on their guide:
--      insert into public.tenant_members (tenant_id, user_id, role)
--      values ('<tenant-uuid>', '<their-auth-user-uuid>', 'owner');
-- ============================================================================
