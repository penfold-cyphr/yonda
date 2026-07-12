-- ============================================================================
-- Extra sample guides: Shoreditch street art + Hip Hop New York
-- All image URLs visually verified against Unsplash.
-- ============================================================================

insert into public.tenants
  (id, slug, name, description, hero_image, default_lat, default_lng, default_zoom, brand_color, is_published, guide_type, author_name, author_bio, price_cents, currency)
values
  (
    'a1b2c3d4-0000-0000-0000-000000000005',
    'shoreditch-graffiti',
    'Graffiti & Street Art in Shoreditch',
    'East London''s open-air gallery — the walls change weekly, and this route catches the best of them, from curated murals to guerrilla paste-ups.',
    'https://images.unsplash.com/photo-1487452066049-a710f7296400?w=1200&q=80',
    51.5245, -0.0754, 14, '#92400e', true,
    'route',
    'Dele Okafor',
    'East London street artist and muralist. Has painted — and been painted over on — half the walls in this guide.',
    700, 'GBP'
  ),
  (
    'a1b2c3d4-0000-0000-0000-000000000006',
    'nyc-hiphop',
    'Hip Hop New York',
    'From the Bronx block parties that started it all to the Harlem stages that made it legend — the real geography of hip hop, uptown.',
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&q=80',
    40.8160, -73.9400, 12, '#92400e', true,
    'location',
    'Andre Carter',
    'Bronx-born DJ and hip hop historian. Been collecting records and stories uptown since 1989.',
    1200, 'USD'
  )
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Locations — Shoreditch (route guide, in walking order)
-- ----------------------------------------------------------------------------

insert into public.locations
  (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, opening_hours, sequence, show_hours)
values
  (
    '50c00001-0000-0000-0000-000000000005',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Brick Lane', 'viewpoint',
    'The spine of London street art — every shutter, wall, and doorway is a rotating gallery.',
    'Start at the Whitechapel end and walk north. Nothing here stays up longer than a few months, which is the point — the street repaints itself. Look up: the best pieces are above the shopfronts where the buffers don''t reach.',
    51.5217, -0.0714, 'Brick Lane, E1', 'Spitalfields',
    array['street-art','murals','walk','market'], 1, true,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    1, false
  ),
  (
    '50c00002-0000-0000-0000-000000000005',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Village Underground Wall', 'viewpoint',
    'Holywell Lane''s giant curated wall — repainted every few weeks by invited artists.',
    'The most prestigious legal wall in London. Village Underground curates who paints it, so the standard is gallery-level and the turnover means you never see the same wall twice. The tube carriages on the roof are studios.',
    51.5254, -0.0800, 'Holywell Lane, EC2A', 'Shoreditch',
    array['street-art','mural','legal-wall','curated'], 1, true,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    2, false
  ),
  (
    '50c00003-0000-0000-0000-000000000005',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Rivington Street', 'activity',
    'Home to some of the area''s longest-surviving pieces — including work protected behind perspex.',
    'The courtyard by Cargo holds pieces that have survived a decade — a rarity here. The street between Shoreditch High Street and Curtain Road picks up new stencil work weekly. Check the car park walls on both sides.',
    51.5262, -0.0797, 'Rivington Street, EC2A', 'Shoreditch',
    array['street-art','stencil','history'], 1, false,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    3, false
  ),
  (
    '50c00004-0000-0000-0000-000000000005',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Sclater Street Car Park', 'viewpoint',
    'Paste-ups, tags, and full-wall burners — the rawest corner of the route.',
    'No curation here. The car park walls off Sclater Street are where crews go over each other week after week. Come on a Sunday when the flea market fills the yard and the walls have fresh work from Saturday night.',
    51.5228, -0.0723, 'Sclater Street, E1', 'Spitalfields',
    array['street-art','tags','raw','market'], 1, false,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    4, false
  ),
  (
    '50c00005-0000-0000-0000-000000000005',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Redchurch Street', 'activity',
    'Slogan paste-ups between designer boutiques — the gentrification front line, painted.',
    'The tension of Shoreditch in one street: text pieces and paste-ups commenting on the boutiques they''re stuck next to. Short, dense, and the best place on the route to see how fast the area is changing.',
    51.5240, -0.0730, 'Redchurch Street, E2', 'Shoreditch',
    array['street-art','paste-up','shopping'], 2, false,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    5, false
  ),
  (
    '50c00006-0000-0000-0000-000000000005',
    'a1b2c3d4-0000-0000-0000-000000000005',
    'Beigel Bake', 'cafe',
    'The 24-hour salt beef beigel that ends every Shoreditch walk — artists, cabbies, and clubbers in one queue.',
    'Open since 1974 and never closed since. The salt beef beigel with mustard and a gherkin is the canonical end to this route. Cash-friendly, brutally quick queue, no seats worth having — eat it on the walk back down Brick Lane.',
    51.5246, -0.0717, '159 Brick Lane, E1 6SB', 'Spitalfields',
    array['food','bagel','institution','late-night'], 1, false,
    '{"monday":"open 24h","tuesday":"open 24h","wednesday":"open 24h","thursday":"open 24h","friday":"open 24h","saturday":"open 24h","sunday":"open 24h"}',
    6, true
  );

-- ----------------------------------------------------------------------------
-- Locations — Hip Hop New York (location guide)
-- ----------------------------------------------------------------------------

insert into public.locations
  (id, tenant_id, name, type, short_description, description, lat, lng, address, neighbourhood, tags, price_level, featured, opening_hours, sequence, show_hours)
values
  (
    '60c00001-0000-0000-0000-000000000006',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Apollo Theater', 'activity',
    'The Harlem stage where legends were made — and booed off. Amateur Night still runs.',
    'Every genre passed through the Apollo, and hip hop was no exception. Wednesday Amateur Night is the same brutal, brilliant crowd that launched careers for 90 years. Rub the Tree of Hope stump before you watch anyone perform.',
    40.8100, -73.9500, '253 W 125th St, Harlem', 'Harlem',
    array['music','venue','history','amateur-night'], 2, true,
    '{"wednesday":"19:30-22:00","thursday":"varies","friday":"varies","saturday":"varies"}',
    null, true
  ),
  (
    '60c00002-0000-0000-0000-000000000006',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'The Hip Hop Museum', 'activity',
    'The Bronx finally has its museum — turntables, tapes, and fifty years of culture at Bronx Point.',
    'Blocks from where Kool Herc ran the party that started everything, the museum covers all four elements: DJing, MCing, breaking, and graffiti. The listening stations alone are worth the ticket. Book ahead on weekends.',
    40.8130, -73.9290, 'Bronx Point, 610 Exterior St', 'South Bronx',
    array['museum','history','culture','four-elements'], 2, true,
    '{"tuesday":"11:00-17:00","wednesday":"11:00-17:00","thursday":"11:00-17:00","friday":"11:00-18:00","saturday":"10:00-18:00","sunday":"11:00-17:00"}',
    null, true
  ),
  (
    '60c00003-0000-0000-0000-000000000006',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Graffiti Hall of Fame', 'viewpoint',
    'A schoolyard at 106th & Park where the best writers in the world have painted since 1980.',
    'Founded by Ray "Sting Ray" Rodriguez to give writers a legal wall, the Hall of Fame is repainted by invitation every year. Peer through the gates any day; come during the summer jam to watch pieces go up live.',
    40.7947, -73.9450, 'E 106th St & Park Ave', 'East Harlem',
    array['graffiti','legal-wall','history'], 1, false,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    null, false
  ),
  (
    '60c00004-0000-0000-0000-000000000006',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Rucker Park', 'activity',
    'Streetball''s cathedral — where hip hop and basketball grew up on the same asphalt.',
    'The Entertainer''s Basketball Classic made Rucker the crossover point of hip hop and hoops: Jay-Z and Fat Joe ran teams, Kevin Durant dropped 66 here. Summer evenings, the sideline is the show.',
    40.8296, -73.9362, '155th St & Frederick Douglass Blvd', 'Harlem',
    array['basketball','streetball','summer','culture'], 1, false,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    null, false
  ),
  (
    '60c00005-0000-0000-0000-000000000006',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Bronx Walk of Fame', 'viewpoint',
    'Street signs along the Grand Concourse honouring Bronx legends — half of them wrote the hip hop canon.',
    'Look up along the Grand Concourse: each sign is a Bronx native who made it, from Grandmaster Flash to Fat Joe. Start at 161st by the courthouse and walk north — it doubles as a South Bronx architecture tour.',
    40.8265, -73.9227, 'Grand Concourse at E 161st St', 'South Bronx',
    array['history','walk','legends'], 1, false,
    '{"monday":"open","tuesday":"open","wednesday":"open","thursday":"open","friday":"open","saturday":"open","sunday":"open"}',
    null, false
  ),
  (
    '60c00006-0000-0000-0000-000000000006',
    'a1b2c3d4-0000-0000-0000-000000000006',
    'Sylvia''s', 'restaurant',
    'Harlem''s soul food queen since 1962 — every rapper who made it ate here, and the walls prove it.',
    'Sylvia Woods fed Harlem for sixty years and the restaurant is still family-run. Sunday gospel brunch needs a reservation; the smothered chicken and cornbread do not need an introduction. Check the photo wall by the register.',
    40.8082, -73.9451, '328 Malcolm X Blvd', 'Harlem',
    array['soul-food','institution','brunch','gospel'], 2, false,
    '{"monday":"11:00-20:00","tuesday":"11:00-20:00","wednesday":"11:00-20:00","thursday":"11:00-20:00","friday":"11:00-21:00","saturday":"11:00-21:00","sunday":"10:00-19:00"}',
    null, true
  );

-- ----------------------------------------------------------------------------
-- Location images (visually verified)
-- ----------------------------------------------------------------------------

insert into public.location_images (location_id, url, alt, sort_order) values
  ('50c00001-0000-0000-0000-000000000005', 'https://images.unsplash.com/photo-1540678931042-41a977082abf?w=1200&q=80', 'Dense colourful graffiti wall on Brick Lane', 0),
  ('50c00002-0000-0000-0000-000000000005', 'https://images.unsplash.com/photo-1565476599063-a9b93037c7f0?w=1200&q=80', 'Multicoloured tags on the Village Underground wall', 0),
  ('50c00003-0000-0000-0000-000000000005', 'https://images.unsplash.com/photo-1494026222377-872a605b54ba?w=1200&q=80', 'Graffiti-covered shutters on Rivington Street', 0),
  ('50c00004-0000-0000-0000-000000000005', 'https://images.unsplash.com/photo-1517776832751-0a7e6993de03?w=1200&q=80', 'Stickered and tagged door at Sclater Street', 0),
  ('50c00005-0000-0000-0000-000000000005', 'https://images.unsplash.com/photo-1576096876569-0cffb1b1268d?w=1200&q=80', 'Time Eats Everything wall piece on Redchurch Street', 0),
  ('50c00006-0000-0000-0000-000000000005', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&q=80', 'Fresh bread at Beigel Bake', 0),
  ('60c00001-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1503095396549-807759245b35?w=1200&q=80', 'Performers silhouetted on a theater stage', 0),
  ('60c00002-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=1200&q=80', 'Neon music sign on a brick wall', 0),
  ('60c00003-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1508162326105-bb8eac9e4630?w=1200&q=80', 'Graffiti-painted brick wall at the Hall of Fame', 0),
  ('60c00004-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1519861531473-9200262188bf?w=1200&q=80', 'Basketball on a wet outdoor court', 0),
  ('60c00005-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=1200&q=80', 'New York street canyon with taxis', 0),
  ('60c00006-0000-0000-0000-000000000006', 'https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&q=80', 'Soul food platter with ribs and sides', 0);

-- ----------------------------------------------------------------------------
-- Reviews
-- ----------------------------------------------------------------------------

insert into public.reviews (location_id, author, rating, body) values
  ('50c00001-0000-0000-0000-000000000005', 'Hannah W.', 5, 'Walked it twice in one weekend and half the walls had already changed. Dele''s notes on who painted what made it.'),
  ('50c00002-0000-0000-0000-000000000005', 'Marco T.', 5, 'Caught an artist mid-repaint on the big wall. Stood there for an hour.'),
  ('50c00006-0000-0000-0000-000000000005', 'Josh P.', 4, 'Salt beef beigel at 2am after the walk. Perfect ending.'),
  ('60c00001-0000-0000-0000-000000000006', 'Denise R.', 5, 'Amateur Night was electric — the crowd is the real judge, exactly like Andre says.'),
  ('60c00002-0000-0000-0000-000000000006', 'Kwame A.', 5, 'The listening stations had me in there for three hours. Fifty years of history done right.'),
  ('60c00006-0000-0000-0000-000000000006', 'Lauren B.', 5, 'Gospel brunch at Sylvia''s — book ahead, thank me later. The cornbread is not a side, it''s the point.');
