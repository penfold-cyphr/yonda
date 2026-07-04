-- ============================================================================
-- Seed: All guides
-- ============================================================================

-- Insert tenants (idempotent)
insert into public.tenants (id, slug, name, description, default_lat, default_lng, default_zoom, brand_color, is_published)
values
  (
    'a1b2c3d4-0000-0000-0000-000000000001',
    'barbados',
    'Barbados',
    'The real Barbados — pink-sand beaches, rum shops, proper fish cutters, and the places visitors rarely find.',
    13.1939,
    -59.5432,
    11,
    '#92400e',
    true
  ),
  (
    'a1b2c3d4-0000-0000-0000-000000000002',
    'speightstown-food',
    'Foodie Tour of Speightstown',
    'The north''s fishing town has the best-kept food secret on the island — fresh catch, Georgian delis, and rum bars on stilts over the water.',
    13.2518,
    -59.6413,
    14,
    '#92400e',
    true
  ),
  (
    'a1b2c3d4-0000-0000-0000-000000000003',
    'east-coast-hiking',
    'Hiking the East Coast',
    'The Atlantic side of Barbados — cliff walks, empty beaches, ancient forest, and pottery villages that tourists never reach.',
    13.2000,
    -59.5300,
    11,
    '#92400e',
    true
  ),
  (
    'a1b2c3d4-0000-0000-0000-000000000004',
    'cropover',
    'On the Road for Cropover',
    'Barbados''s carnival season runs from May to Kadooment Day in August — calypso finals, 4am paint jams, and 40,000 people in costume on Spring Garden.',
    13.1100,
    -59.6200,
    13,
    '#92400e',
    true
  )
on conflict (id) do nothing;

-- Insert locations (idempotent)
insert into public.locations (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, is_published, opening_hours)
values
  (
    '10c00001-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Crane Beach',
    'beach',
    'The most photographed beach on the island — pink coral sand, Atlantic surf, and a clifftop view that earns the trip.',
    'On the south-east coast where the Atlantic meets the Caribbean, Crane Beach has been drawing visitors since the 1800s. The pink tinge in the sand comes from crushed coral. Waves here are real — good for bodysurfing, not for toddlers. The clifftop above offers one of the best views on the island.',
    13.0939,
    -59.4469,
    'Crane, St Philip',
    'St Philip',
    ARRAY['beach', 'atlantic', 'swimming', 'bodysurfing', 'views'],
    1,
    true,
    true,
    '{"monday": "open", "tuesday": "open", "wednesday": "open", "thursday": "open", "friday": "open", "saturday": "open", "sunday": "open"}'
  ),
  (
    '10c00002-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Oistins Fish Fry',
    'activity',
    'Friday night at Oistins is the island''s best evening — grilled mahi-mahi, Banks beer, and dancing in the street.',
    'Every Friday and Saturday night, the fishing village of Oistins transforms into an outdoor party. Vendors grill fresh catch — mahi-mahi, flying fish, shrimp — to order at communal tables. The Banks beer is cold, the music is loud, and the whole island seems to show up. Go hungry, arrive by 8pm.',
    13.0671,
    -59.5357,
    'Oistins Bay Gardens, Christ Church',
    'Oistins',
    ARRAY['fish', 'nightlife', 'local', 'street-food', 'friday-night'],
    2,
    true,
    true,
    '{"friday": "18:00-00:00", "saturday": "18:00-00:00", "monday": "closed", "tuesday": "closed", "wednesday": "closed", "thursday": "closed", "sunday": "closed"}'
  ),
  (
    '10c00003-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'The Cliff',
    'restaurant',
    'The most dramatic setting on the west coast — torchlit terrace above the sea, the Caribbean at your feet.',
    'Built into the coral cliffs of the Platinum Coast, The Cliff has been the benchmark for Barbados fine dining since 1995. Dinner is served on tiered terraces with the Caribbean below, lit by flaming torches. The cooking is modern Caribbean with French influences. Book the lower terrace for the full effect.',
    13.2089,
    -59.6472,
    'Derricks, St James',
    'St James',
    ARRAY['fine-dining', 'seafood', 'views', 'romantic', 'west-coast'],
    4,
    true,
    true,
    '{"monday": "18:30-22:00", "tuesday": "18:30-22:00", "wednesday": "18:30-22:00", "thursday": "18:30-22:00", "friday": "18:30-22:00", "saturday": "18:30-22:00", "sunday": "closed"}'
  ),
  (
    '10c00004-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Bathsheba',
    'beach',
    'The wild east coast — giant mushroom rocks, crashing Atlantic surf, and almost no tourists.',
    'Bathsheba on the east coast is the Barbados that tourists rarely see. The mushroom-shaped rock formations rising from the surf are iconic; the waves here are serious enough to host international surfing competitions. The village is quiet, the rum shop is cheap, and the drive up from Bridgetown through the Scotland District is worth the trip alone.',
    13.2140,
    -59.5270,
    'Bathsheba, St Joseph',
    'St Joseph',
    ARRAY['surfing', 'atlantic', 'nature', 'photography', 'east-coast'],
    1,
    true,
    true,
    '{"monday": "open", "tuesday": "open", "wednesday": "open", "thursday": "open", "friday": "open", "saturday": "open", "sunday": "open"}'
  ),
  (
    '10c00005-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Mullins Beach Bar',
    'bar',
    'The best beach bar on the west coast — sunbeds, rum punches, and calm Caribbean water straight ahead.',
    'Mullins is the Platinum Coast at its most relaxed. The beach bar rents sunbeds and umbrellas, serves rum punches at prices that won''t sting, and the sea here is flat and clear enough for snorkelling. Arrive before 10am to claim a front-row spot; by noon it fills up. The grilled fish sandwich at lunch is worth the wait.',
    13.2515,
    -59.6341,
    'Mullins Bay, St Peter',
    'St Peter',
    ARRAY['beach-bar', 'rum', 'swimming', 'snorkelling', 'west-coast'],
    2,
    false,
    true,
    '{"monday": "09:00-18:00", "tuesday": "09:00-18:00", "wednesday": "09:00-18:00", "thursday": "09:00-18:00", "friday": "09:00-18:00", "saturday": "09:00-18:00", "sunday": "09:00-18:00"}'
  ),
  (
    '10c00006-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Animal Flower Cave',
    'activity',
    'Sea caves cut into the northernmost tip of the island — pools, blowholes, and no crowds.',
    'At the very tip of Barbados, the Animal Flower Cave is a series of sea caves carved into the coral limestone by centuries of Atlantic waves. You can swim in the natural pools inside when conditions allow — the cave keeper will tell you. The surrounding clifftop is wild and mostly empty. The name comes from the sea anemones (animal flowers) found in the pools.',
    13.3339,
    -59.6358,
    'North Point, St Lucy',
    'St Lucy',
    ARRAY['caves', 'nature', 'swimming', 'north-point', 'geology'],
    1,
    false,
    true,
    '{"monday": "09:00-16:00", "tuesday": "09:00-16:00", "wednesday": "09:00-16:00", "thursday": "09:00-16:00", "friday": "09:00-16:00", "saturday": "09:00-16:00", "sunday": "09:00-16:00"}'
  ),
  (
    '10c00007-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Brown Sugar',
    'restaurant',
    'The definitive Bajan lunch — flying fish cutter, macaroni pie, cou-cou, all done properly.',
    'Brown Sugar has been serving traditional Bajan food to locals and in-the-know visitors since 1976. The lunch buffet is the move: flying fish, pepperpot, cou-cou with saltfish, macaroni pie, and rum-spiked desserts. The open-air terrace is shaded and cool. This is where you eat Barbados, not a holiday version of it.',
    13.1011,
    -59.6133,
    'Bay Street, Aquatic Gap, Bridgetown',
    'Bridgetown',
    ARRAY['bajan', 'traditional', 'flying-fish', 'lunch', 'local'],
    2,
    false,
    true,
    '{"monday": "12:00-14:30", "tuesday": "12:00-14:30", "wednesday": "12:00-14:30,18:30-21:30", "thursday": "12:00-14:30,18:30-21:30", "friday": "12:00-14:30,18:30-21:30", "saturday": "18:30-21:30", "sunday": "closed"}'
  ),
  (
    '10c00008-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'St Nicholas Abbey',
    'activity',
    'A 17th-century Jacobean great house, a working rum distillery, and a cherry orchard — unlike anywhere else on the island.',
    'St Nicholas Abbey is one of only three original Jacobean great houses left in the western hemisphere, dating to around 1658. It still operates as a rum distillery using heritage methods; the Heritage Rum is aged in the cellars on site. The house tour includes remarkable archive footage of the estate in the 1930s. The tearoom serves cherry tree jam from the grounds.',
    13.2818,
    -59.5993,
    'Cherry Tree Hill, St Peter',
    'St Peter',
    ARRAY['history', 'rum', 'plantation', 'heritage', 'distillery'],
    2,
    true,
    true,
    '{"monday": "10:00-15:30", "tuesday": "10:00-15:30", "wednesday": "10:00-15:30", "thursday": "10:00-15:30", "friday": "10:00-15:30", "saturday": "closed", "sunday": "closed"}'
  ),
  (
    '10c00009-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Hunte''s Gardens',
    'viewpoint',
    'A botanist''s secret garden hidden in a jungle gully — one of the most extraordinary gardens in the Caribbean.',
    'Anthony Hunte spent decades transforming a steep natural gully in central Barbados into an extraordinary private garden. Enormous palms, bromeliads, and flowering tropicals fill the ravine; classical music plays from speakers hidden in the undergrowth. Anthony himself is often there, worth engaging. Go in the morning before the heat.',
    13.1878,
    -59.5596,
    'Cane Hill, St Joseph',
    'St Joseph',
    ARRAY['gardens', 'nature', 'tropical', 'photography', 'hidden-gem'],
    1,
    false,
    true,
    '{"monday": "09:00-16:00", "tuesday": "09:00-16:00", "wednesday": "09:00-16:00", "thursday": "09:00-16:00", "friday": "09:00-16:00", "saturday": "09:00-16:00", "sunday": "closed"}'
  ),
  (
    '10c00010-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000001',
    'Harbour Lights',
    'bar',
    'Barbados''s best beach party — open-air bar, live bands, and dancing on the sand until late.',
    'Harbour Lights on the Carlisle Bay waterfront is a Barbados institution. The Monday and Wednesday beach parties with live bands and fire-eaters are the headline events; the Friday night affair runs later and harder. It''s touristy but genuinely fun — the kind of place where the energy is real and the rum is cheap. Get there before 9pm for a decent spot.',
    13.0842,
    -59.6222,
    'Bay Street, Bridgetown',
    'Bridgetown',
    ARRAY['nightlife', 'beach-party', 'live-music', 'rum', 'dancing'],
    2,
    false,
    true,
    '{"monday": "20:00-01:00", "wednesday": "20:00-01:00", "friday": "21:00-02:00", "tuesday": "closed", "thursday": "closed", "saturday": "closed", "sunday": "closed"}'
  )
on conflict (id) do nothing;

-- ============================================================================
-- Foodie tour of Speightstown
-- ============================================================================

insert into public.locations (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, is_published, opening_hours)
values
  (
    '10c00011-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'The Fish Pot',
    'restaurant',
    'Barefoot fine dining on the rocks at Little Good Harbour — the freshest catch on the west coast, full stop.',
    'Tucked inside the Little Good Harbour estate just north of Speightstown, The Fish Pot sits right on the water, low tables on the rocks, the Caribbean at arm''s reach. The menu changes with what the boats bring in — expect whole snapper, flying fish, lobster in season. The grilled catch with Creole sauce is the one to order. Book the rock table if you can; it floods at high tide but that''s part of the appeal.',
    13.2648,
    -59.6433,
    'Little Good Harbour, St Peter',
    'Speightstown',
    ARRAY['seafood', 'waterfront', 'fine-dining', 'west-coast', 'fresh-catch'],
    3,
    true,
    true,
    '{"tuesday": "12:00-15:00,18:00-21:30", "wednesday": "12:00-15:00,18:00-21:30", "thursday": "12:00-15:00,18:00-21:30", "friday": "12:00-15:00,18:00-21:30", "saturday": "12:00-15:00,18:00-21:30", "sunday": "12:00-15:00,18:00-21:30", "monday": "closed"}'
  ),
  (
    '10c00012-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'Mango''s By The Sea',
    'restaurant',
    'Speightstown''s best table — sunset on the waterfront terrace, good wine list, cooking that takes local ingredients seriously.',
    'On the Speightstown seafront, Mango''s has been the go-to for a proper sit-down dinner in the north for years. The terrace overlooks the bay and the setting sun; get there before 6pm to catch the light. The menu is Caribbean-international — flying fish, tenderloin, good pasta for anyone not eating fish. The rum punch is made properly, with Cockspur 12.',
    13.2519,
    -59.6413,
    'Queen Street, Speightstown, St Peter',
    'Speightstown',
    ARRAY['waterfront', 'sunset', 'caribbean', 'rum-punch', 'dinner'],
    3,
    true,
    true,
    '{"monday": "18:00-21:30", "tuesday": "18:00-21:30", "wednesday": "18:00-21:30", "thursday": "18:00-21:30", "friday": "18:00-21:30", "saturday": "18:00-21:30", "sunday": "closed"}'
  ),
  (
    '10c00013-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'Orange Street Grocer',
    'cafe',
    'A proper deli-café in the heart of old Speightstown — great coffee, local provisions, and the best sandwiches in the north.',
    'Orange Street Grocer sits in a beautifully restored Georgian shophouse on Speightstown''s main street. It does exactly what a neighbourhood deli should: excellent coffee, freshly made sandwiches on hops bread, local cheeses, Bajan pepper sauce, and cold Banks. The cou-cou arancini are a Saturday special worth timing your trip around. Sit on the front step and watch the street.',
    13.2513,
    -59.6406,
    'Orange Street, Speightstown, St Peter',
    'Speightstown',
    ARRAY['coffee', 'deli', 'sandwiches', 'local', 'breakfast'],
    1,
    false,
    true,
    '{"monday": "08:00-16:00", "tuesday": "08:00-16:00", "wednesday": "08:00-16:00", "thursday": "08:00-16:00", "friday": "08:00-16:00", "saturday": "08:00-15:00", "sunday": "closed"}'
  ),
  (
    '10c00014-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'Speightstown Fish Market',
    'activity',
    'The working heart of the north — fishing boats unload at the dock each morning, the catch sold straight off the ice.',
    'Speightstown has been a fishing port for 350 years and the morning market is one of the island''s most authentic experiences. Boats return around 7am; the catch — flying fish, kingfish, dolphin, red snapper — goes straight onto the ice. Vendors gut and fillet to order. The surrounding streets smell of salt and fry; the hops bread stalls set up by 8am. It''s all over by 10.',
    13.2523,
    -59.6417,
    'Speightstown Esplanade, St Peter',
    'Speightstown',
    ARRAY['fish-market', 'local', 'morning', 'fishing', 'authentic'],
    1,
    false,
    true,
    '{"monday": "07:00-10:00", "tuesday": "07:00-10:00", "wednesday": "07:00-10:00", "thursday": "07:00-10:00", "friday": "07:00-10:00", "saturday": "07:00-10:00", "sunday": "closed"}'
  ),
  (
    '10c00015-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000002',
    'The Fisherman''s Pub',
    'bar',
    'The original Speightstown waterfront bar — cheap rum, flying fish cutters, and dominoes on the terrace since 1976.',
    'Before the west coast had boutique hotels and beach clubs, there was The Fisherman''s Pub. It''s a proper rum bar on stilts over the water; the flying fish cutter is the best on the north coast, served on a soft hops bread roll with plenty of pepper sauce. The Banks is cold, the dominoes are serious, and the fishermen are still there from first light. Don''t dress up.',
    13.2521,
    -59.6414,
    'Queen Street, Speightstown, St Peter',
    'Speightstown',
    ARRAY['rum-shop', 'local', 'flying-fish', 'beer', 'waterfront'],
    1,
    false,
    true,
    '{"monday": "09:00-22:00", "tuesday": "09:00-22:00", "wednesday": "09:00-22:00", "thursday": "09:00-22:00", "friday": "09:00-23:00", "saturday": "09:00-23:00", "sunday": "10:00-20:00"}'
  )
on conflict (id) do nothing;

-- ============================================================================
-- Hiking the East Coast
-- ============================================================================

insert into public.locations (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, is_published, opening_hours)
values
  (
    '10c00016-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Hackleton''s Cliff',
    'viewpoint',
    'The most dramatic view on the island — a 300-metre escarpment above the Atlantic with Scotland District below.',
    'Hackleton''s Cliff is the edge of the Scotland District, a geological fault that drops sharply away to the Atlantic coast. The view from the top — across the cane fields, the mushroom rocks of Bathsheba, and out to sea — is the finest on Barbados. There''s a rough track along the cliff edge; no barriers, no crowds. Local legend says a Scotsman rode off the edge on horseback. The hike along the ridge takes about an hour.',
    13.1718,
    -59.5188,
    'Hackleton''s Cliff, St Joseph',
    'St Joseph',
    ARRAY['viewpoint', 'hiking', 'atlantic', 'geology', 'east-coast'],
    1,
    true,
    true,
    '{"monday": "open", "tuesday": "open", "wednesday": "open", "thursday": "open", "friday": "open", "saturday": "open", "sunday": "open"}'
  ),
  (
    '10c00017-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Cattlewash Beach',
    'beach',
    'Three miles of empty Atlantic shoreline — no sunbeds, no vendors, just big waves and the long walk north.',
    'Cattlewash stretches north from Bathsheba along the Atlantic coast and stays empty all the way. The waves are serious; don''t swim here unless you know what you''re doing. Walk north along the tideline — the sand is firm and the coast is wild. The rusting derelict bath houses at the southern end are a ghost of the Victorian era, when Barbadians came to bathe in the sea air. The round trip to the rocks at the north end is about five miles.',
    13.2042,
    -59.5283,
    'Cattlewash, St Joseph',
    'St Joseph',
    ARRAY['beach', 'walking', 'atlantic', 'empty', 'east-coast'],
    1,
    false,
    true,
    '{"monday": "open", "tuesday": "open", "wednesday": "open", "thursday": "open", "friday": "open", "saturday": "open", "sunday": "open"}'
  ),
  (
    '10c00018-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Chalky Mount Potteries',
    'activity',
    'A hilltop village of working potters using the same clay and coil methods handed down for 300 years.',
    'Chalky Mount in St Andrew sits on a ridge of pale clay that Bajans have been working since the 17th century. The potters here — several small family workshops scattered along the lane — make water coolers, monkeys (clay water jugs), and bowls using the coil method with no wheels. The technique is genuinely ancient. The Chalky Mount ridge itself has good views over the Scotland District. Buy something; it''s more useful than most souvenirs.',
    13.2383,
    -59.5573,
    'Chalky Mount, St Andrew',
    'St Andrew',
    ARRAY['pottery', 'craft', 'heritage', 'scotland-district', 'local'],
    1,
    false,
    true,
    '{"monday": "09:00-16:00", "tuesday": "09:00-16:00", "wednesday": "09:00-16:00", "thursday": "09:00-16:00", "friday": "09:00-16:00", "saturday": "09:00-14:00", "sunday": "closed"}'
  ),
  (
    '10c00019-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Turner''s Hall Wood',
    'activity',
    'The last remnant of the original tropical forest — tall mahogany, silk-cotton trees, and almost no one else.',
    'Turner''s Hall Wood in St Andrew is one of the few places on Barbados that looks anything like it did before the English arrived in 1627. About 50 acres of tropical forest survive here — enormous mahogany, silk-cotton, and sandbox trees, with a canopy that blocks the sun. There''s a rough path through the wood; you''ll need good shoes and insect repellent. It''s quiet, it''s cool, and the birdlife is exceptional. The contrast with the cane fields half a mile away is stark.',
    13.2438,
    -59.5751,
    'Turner''s Hall, St Andrew',
    'St Andrew',
    ARRAY['forest', 'hiking', 'nature', 'birdwatching', 'east-coast'],
    1,
    false,
    true,
    '{"monday": "open", "tuesday": "open", "wednesday": "open", "thursday": "open", "friday": "open", "saturday": "open", "sunday": "open"}'
  ),
  (
    '10c00020-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000003',
    'Martin''s Bay',
    'beach',
    'A forgotten fishing cove in St John — protected inlet, calm swimming, and a rum shop that opens when it feels like it.',
    'Martin''s Bay is a sheltered cove on the south-east coast where the Atlantic calms enough to swim safely. A small fleet of wooden fishing boats moors here; a few houses climb the hill behind. The rum shop at the water''s edge has no fixed hours and no menu — there''s Banks, there''s rum, and sometimes there''s fish. The drive down from the main road through the cane fields is half the point. Almost no tourists find it.',
    13.1478,
    -59.4881,
    'Martin''s Bay, St John',
    'St John',
    ARRAY['hidden-gem', 'fishing-village', 'swimming', 'rum-shop', 'east-coast'],
    1,
    false,
    true,
    '{"monday": "open", "tuesday": "open", "wednesday": "open", "thursday": "open", "friday": "open", "saturday": "open", "sunday": "open"}'
  )
on conflict (id) do nothing;

-- ============================================================================
-- On the road for Cropover
-- ============================================================================

insert into public.locations (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, is_published, opening_hours)
values
  (
    '10c00021-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'Grand Kadooment — Spring Garden',
    'activity',
    'The main event: Kadooment Day, the final Monday of Cropover, 40,000 people in costume on Spring Garden Highway.',
    'Grand Kadooment is the climax of Cropover — Barbados''s carnival, running from May to August. Costume bands of thousands parade down Spring Garden Highway from the National Stadium to Heroes Square in Bridgetown. Each band follows a theme, the music trucks are deafening, and the rum flows all day. To properly road-march you need to register with a band from February onwards; otherwise, find a spot on the barrier near the stadium and watch the bands pass. Kadooment Day is a national holiday.',
    13.1151,
    -59.6325,
    'Spring Garden Highway, St Michael',
    'Bridgetown',
    ARRAY['carnival', 'cropover', 'parade', 'costume', 'kadooment'],
    2,
    true,
    true,
    null
  ),
  (
    '10c00022-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'Pic-O-De-Crop Finals',
    'activity',
    'The calypso competition final — satirical, sharp, and essential. The real Crop Over for Bajans.',
    'Before Kadooment, there is the Pic-O-De-Crop Finals at the National Stadium: the culmination of Barbados''s calypso season. Calypsonians compete to be crowned Pic-O-De-Crop monarch with songs that skewer politicians, dissect national life, and tell uncomfortable truths about Barbadian society. It is sharp, very funny, and goes on until 3am. Tickets sell fast; the upper tier of the stadium is perfectly fine and a third of the price.',
    13.1182,
    -59.6215,
    'National Stadium, Waterford, St Michael',
    'Bridgetown',
    ARRAY['calypso', 'cropover', 'music', 'culture', 'competition'],
    2,
    false,
    true,
    null
  ),
  (
    '10c00023-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'Foreday Morning',
    'activity',
    'The 4am paint-and-powder jam — Cropover''s wildest event, and the one Bajans consider the real thing.',
    'Foreday Morning starts at 4am and runs until the sun is fully up. Revellers covered in paint, powder, chocolate, and mud parade through Bridgetown in a loose procession backed by music trucks. It is filthy, ecstatic, and completely unlike the manicured costume parades of Kadooment. Wear old clothes you will throw away. Bring a good waterproof phone case. Go with someone who knows the route — it changes every year. This is the Cropover event Bajans talk about.',
    13.1050,
    -59.6200,
    'Roebuck Street area, Bridgetown, St Michael',
    'Bridgetown',
    ARRAY['cropover', 'carnival', 'paint', 'nightlife', 'foreday'],
    1,
    true,
    true,
    null
  ),
  (
    '10c00024-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'Cohobblopot',
    'activity',
    'The opening festival night at the National Stadium — the moment the Cropover season officially begins.',
    'Cohobblopot at the National Stadium launches the official Cropover season, usually in late June. It''s an evening of calypso, soca, and costume — the big bands parade their designs for the first time, the season''s calypsonians debut their songs. The evening runs late and gets progressively louder. It''s less international-tourist and more Bajan, which is exactly the point. Tickets are reasonably priced and available at the National Cultural Foundation.',
    13.1182,
    -59.6215,
    'National Stadium, Waterford, St Michael',
    'Bridgetown',
    ARRAY['cropover', 'soca', 'calypso', 'festival', 'opening-night'],
    2,
    false,
    true,
    null
  ),
  (
    '10c00025-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'Heroes Square',
    'viewpoint',
    'The anchor of Bridgetown and the finish line of the Kadooment parade — the public square where Crop Over ends.',
    'Heroes Square in central Bridgetown — formerly Trafalgar Square, renamed in 1999 — is where the Kadooment procession ends and where the island gathers. The statue of Nelson still stands; the square is fringed by the Parliament buildings and the old colonial townhouses of Broad Street. During Cropover it becomes a stage; during the rest of the year it''s the living room of Bridgetown, where rum shops face onto the square and people sit in the shade and watch the town go by.',
    13.1015,
    -59.6158,
    'Heroes Square, Bridgetown, St Michael',
    'Bridgetown',
    ARRAY['cropover', 'bridgetown', 'history', 'parade', 'landmark'],
    1,
    false,
    true,
    '{"monday": "open", "tuesday": "open", "wednesday": "open", "thursday": "open", "friday": "open", "saturday": "open", "sunday": "open"}'
  ),
  (
    '10c00026-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000004',
    'Bagatelle Great House',
    'restaurant',
    'The Cropover season dinner — a 17th-century plantation great house, live steel pan, rum cocktails, and the whole island dressed up.',
    'Bagatelle Great House is a restored plantation house in the hills above Holetown. During Cropover season it becomes a social fixture — Sunday lunches, special fetes, and a rum cocktail list that leans heavily on Mount Gay XO. The kitchen does Caribbean-European cooking, heavy on the fresh fish. The building itself is genuinely old and beautifully kept. In July and August, book ahead; the rum-soaked party circuit ends here more nights than it doesn''t.',
    13.1698,
    -59.6088,
    'Bagatelle, St Thomas',
    'St Thomas',
    ARRAY['cropover', 'fine-dining', 'rum', 'plantation', 'historic'],
    3,
    false,
    true,
    '{"tuesday": "12:00-15:00,19:00-22:00", "wednesday": "12:00-15:00,19:00-22:00", "thursday": "12:00-15:00,19:00-22:00", "friday": "12:00-15:00,19:00-22:00", "saturday": "12:00-15:00,19:00-22:00", "sunday": "12:00-15:00", "monday": "closed"}'
  )
on conflict (id) do nothing;

-- Insert reviews (idempotent — explicit UUIDs allow on conflict)
insert into public.reviews (id, location_id, author, rating, body, source)
values
  ('rev00001-0000-0000-0000-000000000001', '10c00001-0000-0000-0000-000000000001', 'Editors', 5, 'Go early — by 10am the steps down to the beach are crowded. Worth it at any time.', 'editorial'),
  ('rev00002-0000-0000-0000-000000000001', '10c00002-0000-0000-0000-000000000001', 'Editors', 5, 'The mahi-mahi at Miss Enid''s stall. Order it grilled with seasoning, not fried.', 'editorial'),
  ('rev00003-0000-0000-0000-000000000001', '10c00003-0000-0000-0000-000000000001', 'Editors', 5, 'Request the lower terrace when you book. The upper level loses the magic of the waves.', 'editorial'),
  ('rev00004-0000-0000-0000-000000000001', '10c00008-0000-0000-0000-000000000001', 'Editors', 5, 'The 1930s film in the screening room is genuinely moving. Don''t skip it.', 'editorial'),
  ('rev00005-0000-0000-0000-000000000001', '10c00011-0000-0000-0000-000000000001', 'Editors', 5, 'Ask for the rock table at the water''s edge. It floods at high tide — that''s the point.', 'editorial'),
  ('rev00006-0000-0000-0000-000000000001', '10c00012-0000-0000-0000-000000000001', 'Editors', 5, 'Get there at 5:45pm. The light on the bay at sunset from that terrace is worth the early start.', 'editorial'),
  ('rev00007-0000-0000-0000-000000000001', '10c00016-0000-0000-0000-000000000001', 'Editors', 5, 'There are no fences. Go slowly along the edge and look north — Barbados feels small from up here.', 'editorial'),
  ('rev00008-0000-0000-0000-000000000001', '10c00021-0000-0000-0000-000000000001', 'Editors', 5, 'Register with a band in February — don''t try to do this last-minute. The experience inside the band is incomparable.', 'editorial'),
  ('rev00009-0000-0000-0000-000000000001', '10c00023-0000-0000-0000-000000000001', 'Editors', 5, 'Wear clothes you will throw away. Everything. The paint comes out of nothing.', 'editorial')
on conflict (id) do nothing;

-- ============================================================================
-- Shoreditch Graffiti Tour + British Museum Audio Tour
-- ============================================================================

insert into public.tenants (id, slug, name, description, default_lat, default_lng, default_zoom, brand_color, is_published)
values
  (
    'a1b2c3d4-0000-0000-0000-000000000005',
    'shoreditch-graffiti',
    'Walking Graffiti Tour of Shoreditch',
    'A self-guided walk through East London''s open-air gallery — from Brick Lane''s ever-changing walls to the curated murals of Rivington Street.',
    51.5235,
    -0.0760,
    15,
    '#1c1917',
    true
  ),
  (
    'a1b2c3d4-0000-0000-0000-000000000006',
    'british-museum-uncomfortable',
    'A Slightly Uncomfortable Audio Tour of the British Museum',
    'An alternative guide to the museum''s most contested collections — frank, a little funny, and unavoidably awkward.',
    51.5194,
    -0.1270,
    17,
    '#1e3a5f',
    true
  )
on conflict (id) do nothing;

-- Shoreditch — locations
insert into public.locations (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, is_published, opening_hours)
values
  (
    '10c00027-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Shoreditch High Street Arches',
    'viewpoint',
    'The gateway murals that set the tone for the whole walk.',
    'The railway arches and hoardings around Shoreditch High Street station act as a welcome mat for the neighbourhood''s art scene. Pieces change frequently — even if you''ve done this walk before, it''s worth pausing here to see what''s new before heading south.',
    51.5221, -0.0785,
    'Shoreditch High Street, E1',
    'Shoreditch',
    ARRAY['street art', 'murals', 'railway arches', 'photography'],
    null, true, true, null
  ),
  (
    '10c00028-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Village Underground',
    'viewpoint',
    'Vintage Tube carriages on a rooftop — Shoreditch in a nutshell.',
    'Four repurposed London Underground carriages perched on the roof of Village Underground have become one of Shoreditch''s most photographed landmarks. The surrounding walls carry rotating commissions from international artists. Look for the scaffolding murals that change every few weeks — some of the best work appears here first.',
    51.5256, -0.0808,
    '54 Holywell Lane, EC2A 3PQ',
    'Shoreditch',
    ARRAY['street art', 'installation', 'iconic', 'photography'],
    null, true, true, null
  ),
  (
    '10c00029-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Great Eastern Street',
    'viewpoint',
    'Big walls, big statements.',
    'The long blank walls facing Great Eastern Street attract ambitious large-scale commissions — floor-to-ceiling portraits and abstract works that make the street feel like a museum without a roof. These pieces tend to be high-budget and stick around long enough to become landmarks. Look up: some of the best work starts above the shopfronts.',
    51.5248, -0.0826,
    'Great Eastern Street, EC2A',
    'Shoreditch',
    ARRAY['street art', 'large scale', 'murals', 'iconic'],
    null, false, true, null
  ),
  (
    '10c00030-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Rivington Street',
    'viewpoint',
    'The street that put Shoreditch on the art map.',
    'This short stretch between Old Street and Curtain Road is lined with some of the neighbourhood''s most considered murals. Pieces here tend to last longer and be more carefully curated than the quick-turnaround work on Brick Lane — a good place to find artists you''ll be hearing more about. The walls have changed hands between galleries and collective studios for over twenty years.',
    51.5236, -0.0796,
    'Rivington Street, EC2A',
    'Shoreditch',
    ARRAY['street art', 'murals', 'curated', 'photography'],
    null, false, true, null
  ),
  (
    '10c00031-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Cargo',
    'activity',
    'Iconic venue where the walls are as live as the music inside.',
    'The railway arches beneath Cargo have been a rotating canvas for street artists for over two decades. Look for large-scale pieces by recognised names alongside newer work from up-and-coming locals. The arch structure itself is part of the composition — few other venues integrate architecture and art this naturally. The back terraces are painted too; don''t just look at the front.',
    51.5244, -0.0793,
    '83 Rivington Street, EC2A 3AY',
    'Shoreditch',
    ARRAY['street art', 'graffiti', 'murals', 'night out'],
    null, false, true, null
  ),
  (
    '10c00032-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Redchurch Street',
    'activity',
    'Where the art is as considered as the coffee.',
    'Redchurch Street''s boutique-lined walls host more refined commissions alongside independent gallery pop-ups. It''s the quieter, more gallery-minded sibling to Brick Lane — a good place to spot emerging names before they make it onto the bigger walls around the corner. Check the side alleys; pop-up exhibitions appear and disappear without notice.',
    51.5240, -0.0752,
    'Redchurch Street, E2',
    'Shoreditch',
    ARRAY['street art', 'galleries', 'boutique', 'discovery'],
    null, false, true, null
  ),
  (
    '10c00033-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Old Truman Brewery',
    'activity',
    'A former industrial giant turned East London''s creative headquarters.',
    'The Old Truman Brewery complex is packed with studios, markets, and gallery spaces. The exterior walls have hosted everyone from Banksy to large-format commissioned murals. Duck into the inner courtyards — some of the best pieces are hidden from the street entirely. On weekends the Vintage and Sunday UpMarket fill the yard and the art blends into the market energy.',
    51.5224, -0.0727,
    '91 Brick Lane, E1 6QL',
    'Brick Lane',
    ARRAY['street art', 'markets', 'creative hub', 'history'],
    null, true, true, null
  ),
  (
    '10c00034-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Brick Lane',
    'activity',
    'The ever-changing open-air gallery of East London.',
    'London''s most democratic art space — anyone can paint over anything. Walk the full length from Bethnal Green Road to Whitechapel Road and you''ll pass hundreds of pieces in every style, from pixel art to photorealism. Come back six months later and almost nothing will be the same. The density of work is highest around the Truman Brewery end.',
    51.5227, -0.0716,
    'Brick Lane, E1',
    'Brick Lane',
    ARRAY['street art', 'graffiti', 'culture', 'walking'],
    null, true, true, null
  ),
  (
    '10c00035-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Hanbury Street & Fashion Street',
    'viewpoint',
    'Hidden gems off the main drag.',
    'Step off Brick Lane onto Hanbury Street or Fashion Street and the crowds thin out instantly. These back streets are where artists work without audience pressure — the results tend to be stranger, more personal, and more interesting than the showcase pieces on the main road. A few walls have been painted by the same artists for a decade; the layers of old work showing through are part of the composition.',
    51.5207, -0.0717,
    'Hanbury Street, E1',
    'Brick Lane',
    ARRAY['street art', 'hidden', 'off the beaten track', 'photography'],
    null, false, true, null
  ),
  (
    '10c00036-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Boxpark',
    'activity',
    'Shipping container dining with art on the side.',
    'Boxpark isn''t just a food hall — the stacked shipping containers are themselves a canvas. The interior columns, external walls, and service corridors all carry commissioned work. Grab a coffee, take a slow lap, and look up: some of the best pieces are above eye level. The art here skews younger and more graphic than the murals around the corner on Rivington Street.',
    51.5225, -0.0786,
    '2-10 Bethnal Green Road, E1 6GY',
    'Shoreditch',
    ARRAY['street art', 'food', 'shipping containers', 'social'],
    null, false, true, null
  )
on conflict (id) do nothing;

-- British Museum — locations
insert into public.locations (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, is_published, opening_hours)
values
  (
    '10c00037-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'The Elgin Marbles — Room 18',
    'viewpoint',
    'The sculptures that have been launching diplomatic incidents since 1801.',
    'Lord Elgin removed these marble friezes from the Parthenon claiming permission from the Ottoman occupiers of Greece — a justification disputed ever since. The Greek government has requested their return since 1832. Athens has even built a dedicated museum with empty lit spaces where these pieces would sit, with a direct view of the Parthenon. The British Museum''s position is that they''re better understood in London. The sculptures are spectacular either way.',
    51.5200, -0.1274,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['ancient greece', 'sculpture', 'parthenon', 'controversy', 'repatriation'],
    1, true, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00038-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'The Rosetta Stone — Room 4',
    'viewpoint',
    'The museum''s most visited object. Egypt has been asking for it back since 1982.',
    'Discovered by Napoleon''s soldiers in 1799 and transferred to British custody after military defeat in 1801, the Rosetta Stone is the museum''s single most visited object. Its trilingual inscription unlocked the reading of ancient Egyptian hieroglyphics. Egypt has formally requested its return. The museum says it''s better understood in a comparative context. The Egyptians have built rather impressive museums of their own.',
    51.5188, -0.1271,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['egypt', 'hieroglyphics', 'ancient history', 'controversy', 'repatriation'],
    1, true, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00039-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'The Benin Bronzes — Room 25',
    'viewpoint',
    'Masterworks of West African metalworking, seized during an 1897 military campaign.',
    'These brass plaques and sculptures from the Kingdom of Benin represent some of the finest metalwork ever produced anywhere on earth. They were seized during the British punitive expedition of 1897 when the royal palace was burned and looted. They are not simply art — they are historical records, royal regalia, and sacred objects. Several major institutions have begun returning their pieces. The British Museum is in "ongoing dialogue". The wall text does not use the word "looted".',
    51.5200, -0.1261,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['nigeria', 'benin', 'bronzes', 'west africa', 'controversy', 'repatriation'],
    1, true, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00040-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Maqdala Collection',
    'viewpoint',
    'Sacred Ethiopian objects taken during an 1868 military expedition. Still here.',
    'Illuminated manuscripts, processional crosses, and royal regalia removed from Emperor Tewodros II''s mountain fortress after the British military assault of 1868. The Emperor killed himself rather than be captured; British forces took his library. Many of these objects are sacred to the Ethiopian Orthodox Church. Ethiopia has formally requested their return since the 1960s — sixty years of asking, met with the museum "considering it".',
    51.5198, -0.1268,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['ethiopia', 'sacred objects', 'manuscripts', 'orthodox', 'controversy', 'repatriation'],
    1, false, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00041-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Hoa Hakananai''a — Room 24',
    'viewpoint',
    'A sacred Easter Island ancestor, 11,000 kilometres from where he belongs.',
    'His name means "lost friend". He was removed from Easter Island by the crew of HMS Topaze in 1868, at a moment when disease and slave raids had reduced the Rapa Nui population to fewer than 100 people. In Rapa Nui belief, these figures are ancestors whose purpose is to face inland and protect their communities. He is facing a glass cabinet in Bloomsbury instead. Chile and the Rapa Nui people have repeatedly requested his return.',
    51.5200, -0.1265,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['easter island', 'rapa nui', 'pacific', 'sacred', 'moai', 'controversy', 'repatriation'],
    1, false, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00042-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'The Amaravati Sculptures — Room 33',
    'viewpoint',
    'Buddhist carvings from a sacred stupa, dismantled by colonial officials in the 1800s.',
    'These carved marble panels once decorated the Amaravati stupa in Andhra Pradesh — one of the great Buddhist monuments of the ancient world, in active use for over a thousand years. British colonial officials dismantled the stupa in the 19th century and sent the finest panels to London. The Indian government has requested their return. Buddhism is still very much alive in India; these are not artifacts from a dead religion.',
    51.5198, -0.1252,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['india', 'buddhism', 'ancient sculpture', 'sacred', 'controversy', 'repatriation'],
    1, false, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00043-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Aboriginal Australian Collections — Room 26',
    'viewpoint',
    'Some of these objects are too sacred to describe here. That is part of the problem.',
    'Certain Aboriginal Australian sacred objects are restricted — they can only be seen by specific initiated members of specific communities. Displaying them publicly violates Aboriginal law and causes genuine spiritual distress to those communities. They were collected during the colonial period when Aboriginal Australians had no legal rights. Some have been repatriated. Others remain in display cases or storage, 15,000 kilometres from home.',
    51.5200, -0.1258,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['australia', 'aboriginal', 'indigenous', 'sacred objects', 'repatriation'],
    1, false, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00044-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Chinese Collection — The Opium Connection',
    'viewpoint',
    'Beautiful ceramics with an uncomfortable provenance.',
    'Much of this collection entered Britain during or after the Opium Wars — two conflicts fought to force China to accept British drug imports. The Old Summer Palace in Beijing was looted and burned by British and French forces in 1860. Some of what was taken ended up here. China has become increasingly vocal about the return of artifacts from this era. The wall text concentrates on glazing technique.',
    51.5196, -0.1252,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['china', 'ceramics', 'opium wars', 'colonial history', 'controversy'],
    1, false, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00045-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'The Enlightenment Gallery — Room 1',
    'viewpoint',
    'Where 18th-century gentlemen catalogued the world they were busy taking apart.',
    'The museum''s original gallery, arranged in the style of an Enlightenment cabinet of curiosities — genuinely beautiful. Sir Hans Sloane, whose collection founded the museum, was a physician who made his fortune in Jamaica. His wealth came in part from slave plantations. The museum does not dwell on that detail. The ideals of universal knowledge on display here are admirable. The means of assembling the collection were complicated.',
    51.5190, -0.1254,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['enlightenment', 'history of museums', 'colonial', 'cabinets of curiosity'],
    1, false, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  ),
  (
    '10c00046-0000-0000-0000-000000000001',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'The Great Court',
    'viewpoint',
    'The end of the tour. Worth sitting with the question it raises.',
    'Norman Foster''s glass-and-steel canopy covers the Victorian courtyard at the museum''s heart. Around eight million people pass through here every year. As you stand at the centre of it, surrounded by galleries full of objects from every culture on earth, it is worth asking: how many of these would be here if anyone had asked permission first? The museum is genuinely world-class. That and the other thing can both be true at once.',
    51.5193, -0.1270,
    'Great Russell Street, WC1B 3DG',
    'Bloomsbury',
    ARRAY['architecture', 'great court', 'reflection', 'colonial legacy'],
    1, true, true,
    '{"monday": "10:00-17:00", "tuesday": "10:00-17:00", "wednesday": "10:00-17:00", "thursday": "10:00-17:00", "friday": "10:00-20:30", "saturday": "10:00-17:00", "sunday": "10:00-17:00"}'
  )
on conflict (id) do nothing;

-- Reviews for new guides (idempotent — explicit UUIDs allow on conflict)
insert into public.reviews (id, location_id, author, rating, body, source)
values
  ('rev00010-0000-0000-0000-000000000001', '10c00027-0000-0000-0000-000000000001', 'Editors', 5, 'Come on a weekday morning — the walls are the same but you can actually photograph them without someone''s shoulder in the frame.', 'editorial'),
  ('rev00011-0000-0000-0000-000000000001', '10c00028-0000-0000-0000-000000000001', 'Editors', 5, 'Stand at the junction of Holywell Lane and Great Eastern Street. The carriages on the roof, the murals below, the railway arch behind you — it''s the most complete picture of what Shoreditch is.', 'editorial'),
  ('rev00012-0000-0000-0000-000000000001', '10c00034-0000-0000-0000-000000000001', 'Editors', 5, 'Walk it south to north. The work gets wilder and more personal the further you get from the tourists.', 'editorial'),
  ('rev00013-0000-0000-0000-000000000001', '10c00037-0000-0000-0000-000000000001', 'Editors', 5, 'The frieze pieces that remain in Athens are displayed with the Parthenon directly behind them. It is worth looking that up before you stand here.', 'editorial'),
  ('rev00014-0000-0000-0000-000000000001', '10c00038-0000-0000-0000-000000000001', 'Editors', 5, 'Go on a Friday evening. The crowds thin out after 5pm and you can actually get close enough to read the three scripts side by side.', 'editorial'),
  ('rev00015-0000-0000-0000-000000000001', '10c00039-0000-0000-0000-000000000001', 'Editors', 5, 'Look at the craftsmanship first — the precision of the casting, the layered composition of the plaques. Then read the label. The order matters.', 'editorial'),
  ('rev00016-0000-0000-0000-000000000001', '10c00046-0000-0000-0000-000000000001', 'Editors', 5, 'Sit under the dome for ten minutes. Eight million people a year come here. Ask yourself what brings them, and what they take with them when they leave.', 'editorial')
on conflict (id) do nothing;

-- ============================================================================
-- Images — tenant hero images + location galleries
-- ============================================================================

-- Hero images (idempotent updates)
update public.tenants set hero_image = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80' where slug = 'barbados';
update public.tenants set hero_image = 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80' where slug = 'speightstown-food';
update public.tenants set hero_image = 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&q=80' where slug = 'east-coast-hiking';
update public.tenants set hero_image = 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80' where slug = 'cropover';
update public.tenants set hero_image = 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&q=80' where slug = 'shoreditch-graffiti';
update public.tenants set hero_image = 'https://images.unsplash.com/photo-1564399579809-a5a793e2d543?auto=format&fit=crop&q=80' where slug = 'british-museum-uncomfortable';

-- Ensure UK guides use the full-colour streets map (not a grey/light style)
update public.tenants set map_style = 'mapbox://styles/mapbox/streets-v12' where slug = 'shoreditch-graffiti';
update public.tenants set map_style = 'mapbox://styles/mapbox/streets-v12' where slug = 'british-museum-uncomfortable';

-- Location image galleries (2 images per location, sort_order 0 = primary thumbnail)
insert into public.location_images (id, location_id, url, alt, sort_order) values

-- ── Barbados ─────────────────────────────────────────────────────────────────
-- Crane Beach
('10d00001-0000-0000-0000-000000000001','10c00001-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80','Pink coral sand and turquoise water at Crane Beach',0),
('10d00002-0000-0000-0000-000000000001','10c00001-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&q=80','Atlantic waves rolling into Crane Beach',1),
-- Oistins Fish Fry
('10d00003-0000-0000-0000-000000000001','10c00002-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80','Grilled flying fish at Oistins Fish Fry',0),
('10d00004-0000-0000-0000-000000000001','10c00002-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80','Friday night spread at Oistins',1),
-- The Cliff
('10d00005-0000-0000-0000-000000000001','10c00003-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&q=80','The Cliff — torchlit terrace dining above the sea',0),
('10d00006-0000-0000-0000-000000000001','10c00003-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&q=80','The Cliff — Caribbean sea from the terrace',1),
-- Bathsheba
('10d00007-0000-0000-0000-000000000001','10c00004-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&q=80','Bathsheba — Atlantic surf breaking on the mushroom rocks',0),
('10d00008-0000-0000-0000-000000000001','10c00004-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&q=80','Bathsheba — wild east coast Atlantic coastline',1),
-- Mullins Beach Bar
('10d00009-0000-0000-0000-000000000001','10c00005-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&q=80','Mullins Beach — calm Caribbean water',0),
('10d00010-0000-0000-0000-000000000001','10c00005-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&q=80','Mullins Beach Bar — rum punches and sunbeds',1),
-- Animal Flower Cave
('10d00011-0000-0000-0000-000000000001','10c00006-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1468413253538-d9d31af83839?auto=format&fit=crop&q=80','Animal Flower Cave — sea cave pools at North Point',0),
('10d00012-0000-0000-0000-000000000001','10c00006-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&q=80','Animal Flower Cave — clifftop above the Atlantic',1),
-- Brown Sugar
('10d00013-0000-0000-0000-000000000001','10c00007-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80','Brown Sugar — traditional Bajan lunch buffet',0),
('10d00014-0000-0000-0000-000000000001','10c00007-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80','Brown Sugar — flying fish, Bajan style',1),
-- St Nicholas Abbey
('10d00015-0000-0000-0000-000000000001','10c00008-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1543430388-29c8e6cf7fea?auto=format&fit=crop&q=80','St Nicholas Abbey — Jacobean great house facade',0),
('10d00016-0000-0000-0000-000000000001','10c00008-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&q=80','St Nicholas Abbey — heritage rum from the on-site distillery',1),
-- Hunte's Gardens
('10d00017-0000-0000-0000-000000000001','10c00009-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1516912481800-cf5b3a6a4af1?auto=format&fit=crop&q=80','Hunte''s Gardens — tropical plants in the jungle gully',0),
('10d00018-0000-0000-0000-000000000001','10c00009-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&q=80','Hunte''s Gardens — forest canopy overhead',1),
-- Harbour Lights
('10d00019-0000-0000-0000-000000000001','10c00010-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1510798831971-aaadbb55c9f9?auto=format&fit=crop&q=80','Harbour Lights — open-air beach bar at night',0),
('10d00020-0000-0000-0000-000000000001','10c00010-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&q=80','Harbour Lights — rum cocktails on Carlisle Bay beach',1),

-- ── Speightstown ──────────────────────────────────────────────────────────────
-- The Fish Pot
('10d00021-0000-0000-0000-000000000001','10c00011-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80','The Fish Pot — fresh catch on the rocks at Little Good Harbour',0),
('10d00022-0000-0000-0000-000000000001','10c00011-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80','The Fish Pot — Caribbean tables at the water''s edge',1),
-- Mango's By The Sea
('10d00023-0000-0000-0000-000000000001','10c00012-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&q=80','Mango''s By The Sea — waterfront dinner on the Speightstown seafront',0),
('10d00024-0000-0000-0000-000000000001','10c00012-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&q=80','Mango''s By The Sea — bay view at sunset',1),
-- Orange Street Grocer
('10d00025-0000-0000-0000-000000000001','10c00013-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&q=80','Orange Street Grocer — coffee and fresh provisions',0),
('10d00026-0000-0000-0000-000000000001','10c00013-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80','Orange Street Grocer — local produce and sandwiches on hops bread',1),
-- Speightstown Fish Market
('10d00027-0000-0000-0000-000000000001','10c00014-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1540914124281-342587941389?auto=format&fit=crop&q=80','Speightstown Fish Market — morning catch laid on ice',0),
('10d00028-0000-0000-0000-000000000001','10c00014-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80','Speightstown Fish Market — flying fish and red snapper',1),
-- The Fisherman's Pub
('10d00029-0000-0000-0000-000000000001','10c00015-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1551538827-9c037cb4f32a?auto=format&fit=crop&q=80','The Fisherman''s Pub — cold Banks and rum on the waterfront',0),
('10d00030-0000-0000-0000-000000000001','10c00015-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&q=80','The Fisherman''s Pub — stilts over Speightstown bay',1),

-- ── East Coast Hiking ─────────────────────────────────────────────────────────
-- Hackleton's Cliff
('10d00031-0000-0000-0000-000000000001','10c00016-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1502791451862-7ad6a2f60399?auto=format&fit=crop&q=80','Hackleton''s Cliff — 300-metre escarpment above the Atlantic',0),
('10d00032-0000-0000-0000-000000000001','10c00016-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&q=80','Hackleton''s Cliff — Atlantic view from the Scotland District ridge',1),
-- Cattlewash Beach
('10d00033-0000-0000-0000-000000000001','10c00017-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&q=80','Cattlewash — wild, empty Atlantic shoreline',0),
('10d00034-0000-0000-0000-000000000001','10c00017-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1476673160081-cf065607f449?auto=format&fit=crop&q=80','Cattlewash — three miles of beach stretching north',1),
-- Chalky Mount Potteries
('10d00035-0000-0000-0000-000000000001','10c00018-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1493106641680-dc47e89b4a51?auto=format&fit=crop&q=80','Chalky Mount — traditional coil pottery techniques',0),
('10d00036-0000-0000-0000-000000000001','10c00018-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&q=80','Chalky Mount — ridge views over the Scotland District',1),
-- Turner's Hall Wood
('10d00037-0000-0000-0000-000000000001','10c00019-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&q=80','Turner''s Hall Wood — ancient mahogany and silk-cotton forest',0),
('10d00038-0000-0000-0000-000000000001','10c00019-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80','Turner''s Hall Wood — 50 acres of original tropical canopy',1),
-- Martin's Bay
('10d00039-0000-0000-0000-000000000001','10c00020-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1476673160081-cf065607f449?auto=format&fit=crop&q=80','Martin''s Bay — sheltered fishing cove in St John',0),
('10d00040-0000-0000-0000-000000000001','10c00020-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1540914124281-342587941389?auto=format&fit=crop&q=80','Martin''s Bay — wooden fishing boats at rest in the inlet',1),

-- ── Cropover ──────────────────────────────────────────────────────────────────
-- Grand Kadooment
('10d00041-0000-0000-0000-000000000001','10c00021-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80','Grand Kadooment — costumed bands on Spring Garden Highway',0),
('10d00042-0000-0000-0000-000000000001','10c00021-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80','Grand Kadooment — 40,000 revellers on Kadooment Day',1),
-- Pic-O-De-Crop Finals
('10d00043-0000-0000-0000-000000000001','10c00022-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1504247220648-61b03c26d2de?auto=format&fit=crop&q=80','Pic-O-De-Crop Finals — calypso competition at the National Stadium',0),
('10d00044-0000-0000-0000-000000000001','10c00022-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80','Pic-O-De-Crop Finals — stadium crowd runs until 3am',1),
-- Foreday Morning
('10d00045-0000-0000-0000-000000000001','10c00023-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80','Foreday Morning — paint-and-powder parade at 4am',0),
('10d00046-0000-0000-0000-000000000001','10c00023-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1504247220648-61b03c26d2de?auto=format&fit=crop&q=80','Foreday Morning — pre-dawn procession through Bridgetown',1),
-- Cohobblopot
('10d00047-0000-0000-0000-000000000001','10c00024-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80','Cohobblopot — opening night of the Crop Over season',0),
('10d00048-0000-0000-0000-000000000001','10c00024-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80','Cohobblopot — soca and costumed bands at the National Stadium',1),
-- Heroes Square
('10d00049-0000-0000-0000-000000000001','10c00025-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1543430388-29c8e6cf7fea?auto=format&fit=crop&q=80','Heroes Square — colonial waterfront of central Bridgetown',0),
('10d00050-0000-0000-0000-000000000001','10c00025-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&q=80','Heroes Square — Parliament buildings at the Kadooment finish line',1),
-- Bagatelle Great House
('10d00051-0000-0000-0000-000000000001','10c00026-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&q=80','Bagatelle Great House — 17th-century plantation in the St Thomas hills',0),
('10d00052-0000-0000-0000-000000000001','10c00026-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&q=80','Bagatelle Great House — Cropover season dinner under the stars',1),

-- ── Shoreditch Graffiti Tour ──────────────────────────────────────────────────
-- Shoreditch High Street Arches
('10d00053-0000-0000-0000-000000000001','10c00027-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&q=80','Shoreditch High Street — murals on the railway arch hoardings',0),
('10d00054-0000-0000-0000-000000000001','10c00027-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1578301978162-7b4f45ffde09?auto=format&fit=crop&q=80','Shoreditch High Street — changing street art near the station',1),
-- Village Underground
('10d00055-0000-0000-0000-000000000001','10c00028-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1567360425618-1594206637d2?auto=format&fit=crop&q=80','Village Underground — repurposed Tube carriages on the rooftop',0),
('10d00056-0000-0000-0000-000000000001','10c00028-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&q=80','Village Underground — commissioned murals on surrounding walls',1),
-- Great Eastern Street
('10d00057-0000-0000-0000-000000000001','10c00029-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1578301978162-7b4f45ffde09?auto=format&fit=crop&q=80','Great Eastern Street — large-scale mural commission',0),
('10d00058-0000-0000-0000-000000000001','10c00029-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1501533571-e4e1b7e49ab3?auto=format&fit=crop&q=80','Great Eastern Street — floor-to-ceiling street art',1),
-- Rivington Street
('10d00059-0000-0000-0000-000000000001','10c00030-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&q=80','Rivington Street — curated murals between Old Street and Curtain Road',0),
('10d00060-0000-0000-0000-000000000001','10c00030-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1567360425618-1594206637d2?auto=format&fit=crop&q=80','Rivington Street — gallery-quality street art',1),
-- Cargo
('10d00061-0000-0000-0000-000000000001','10c00031-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1501533571-e4e1b7e49ab3?auto=format&fit=crop&q=80','Cargo — two decades of rotating street art on the railway arches',0),
('10d00062-0000-0000-0000-000000000001','10c00031-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1578301978162-7b4f45ffde09?auto=format&fit=crop&q=80','Cargo — commissioned murals integrated with the arch structure',1),
-- Redchurch Street
('10d00063-0000-0000-0000-000000000001','10c00032-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1567360425618-1594206637d2?auto=format&fit=crop&q=80','Redchurch Street — refined commissions on boutique-lined walls',0),
('10d00064-0000-0000-0000-000000000001','10c00032-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&q=80','Redchurch Street — gallery pop-up and independent commission',1),
-- Old Truman Brewery
('10d00065-0000-0000-0000-000000000001','10c00033-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1578301978162-7b4f45ffde09?auto=format&fit=crop&q=80','Old Truman Brewery — large-scale exterior murals',0),
('10d00066-0000-0000-0000-000000000001','10c00033-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1501533571-e4e1b7e49ab3?auto=format&fit=crop&q=80','Old Truman Brewery — hidden courtyard street art',1),
-- Brick Lane
('10d00067-0000-0000-0000-000000000001','10c00034-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&q=80','Brick Lane — London''s most democratic open-air gallery',0),
('10d00068-0000-0000-0000-000000000001','10c00034-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1578301978162-7b4f45ffde09?auto=format&fit=crop&q=80','Brick Lane — layers of old work showing through new paint',1),
-- Hanbury & Fashion Street
('10d00069-0000-0000-0000-000000000001','10c00035-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1501533571-e4e1b7e49ab3?auto=format&fit=crop&q=80','Hanbury Street — personal street art away from the main drag',0),
('10d00070-0000-0000-0000-000000000001','10c00035-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1567360425618-1594206637d2?auto=format&fit=crop&q=80','Fashion Street — strange, unguarded work off Brick Lane',1),
-- Boxpark
('10d00071-0000-0000-0000-000000000001','10c00036-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1578301978162-7b4f45ffde09?auto=format&fit=crop&q=80','Boxpark — shipping containers as canvas',0),
('10d00072-0000-0000-0000-000000000001','10c00036-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&q=80','Boxpark — commissioned art on interior columns and walls',1),

-- ── British Museum Audio Tour ─────────────────────────────────────────────────
-- Elgin Marbles — Room 18
('10d00073-0000-0000-0000-000000000001','10c00037-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1580130732478-4e339fb33246?auto=format&fit=crop&q=80','Elgin Marbles — Parthenon marble friezes in Room 18',0),
('10d00074-0000-0000-0000-000000000001','10c00037-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Elgin Marbles — the Parthenon Gallery, British Museum',1),
-- Rosetta Stone — Room 4
('10d00075-0000-0000-0000-000000000001','10c00038-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1580130732478-4e339fb33246?auto=format&fit=crop&q=80','Rosetta Stone — trilingual inscription in hieroglyphic, Demotic and Greek',0),
('10d00076-0000-0000-0000-000000000001','10c00038-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Rosetta Stone — Room 4, Egyptian galleries',1),
-- Benin Bronzes — Room 25
('10d00077-0000-0000-0000-000000000001','10c00039-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1580130732478-4e339fb33246?auto=format&fit=crop&q=80','Benin Bronzes — royal brass plaques from the Kingdom of Benin',0),
('10d00078-0000-0000-0000-000000000001','10c00039-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Benin Bronzes — Room 25, Africa galleries',1),
-- Maqdala Collection
('10d00079-0000-0000-0000-000000000001','10c00040-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Maqdala Collection — Ethiopian illuminated manuscripts',0),
('10d00080-0000-0000-0000-000000000001','10c00040-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1580130732478-4e339fb33246?auto=format&fit=crop&q=80','Maqdala Collection — processional crosses and royal regalia',1),
-- Hoa Hakananai'a — Room 24
('10d00081-0000-0000-0000-000000000001','10c00041-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1580130732478-4e339fb33246?auto=format&fit=crop&q=80','Hoa Hakananai''a — Easter Island moai ancestor in Room 24',0),
('10d00082-0000-0000-0000-000000000001','10c00041-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Hoa Hakananai''a — 11,000 kilometres from Easter Island',1),
-- Amaravati Sculptures — Room 33
('10d00083-0000-0000-0000-000000000001','10c00042-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1580130732478-4e339fb33246?auto=format&fit=crop&q=80','Amaravati Sculptures — 2nd-century BCE Buddhist carved marble',0),
('10d00084-0000-0000-0000-000000000001','10c00042-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Amaravati Sculptures — Room 33, South Asia galleries',1),
-- Aboriginal Australian Collections — Room 26
('10d00085-0000-0000-0000-000000000001','10c00043-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Aboriginal Australian Collections — Room 26',0),
('10d00086-0000-0000-0000-000000000001','10c00043-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1580130732478-4e339fb33246?auto=format&fit=crop&q=80','Aboriginal Australian Collections — sacred objects on display',1),
-- Chinese Collection
('10d00087-0000-0000-0000-000000000001','10c00044-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1580130732478-4e339fb33246?auto=format&fit=crop&q=80','Chinese Collection — Tang and Ming dynasty ceramics',0),
('10d00088-0000-0000-0000-000000000001','10c00044-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Chinese Collection — Room 33b display cases',1),
-- Enlightenment Gallery — Room 1
('10d00089-0000-0000-0000-000000000001','10c00045-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','Enlightenment Gallery — original museum cabinets of curiosity',0),
('10d00090-0000-0000-0000-000000000001','10c00045-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1564399579809-a5a793e2d543?auto=format&fit=crop&q=80','Enlightenment Gallery — Room 1, the museum''s founding collection',1),
-- The Great Court
('10d00091-0000-0000-0000-000000000001','10c00046-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1564399579809-a5a793e2d543?auto=format&fit=crop&q=80','The Great Court — Norman Foster''s glass-and-steel canopy',0),
('10d00092-0000-0000-0000-000000000001','10c00046-0000-0000-0000-000000000001','https://images.unsplash.com/photo-1553913861-c0fddf2619c0?auto=format&fit=crop&q=80','The Great Court — the heart of the British Museum',1)

on conflict (id) do nothing;
