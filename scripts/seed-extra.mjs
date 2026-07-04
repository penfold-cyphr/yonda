// One-off: push supabase/seed-extra.sql content to the live DB via PostgREST.
// Run: node scripts/seed-extra.mjs   (reads .env.local)
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])
);

const BASE = `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1`;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;

async function insert(table, rows) {
  const res = await fetch(`${BASE}/${table}`, {
    method: 'POST',
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });
  console.log(table, res.status, res.ok ? 'ok' : await res.text());
}

const T_SHOREDITCH = 'a1b2c3d4-0000-0000-0000-000000000005';
const T_NYC = 'a1b2c3d4-0000-0000-0000-000000000006';
const img = (id) => `https://images.unsplash.com/photo-${id}?w=1200&q=80`;
const allWeek = Object.fromEntries(
  ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => [d, 'open'])
);

await insert('tenants', [
  {
    id: T_SHOREDITCH, slug: 'shoreditch-graffiti',
    name: 'Graffiti & Street Art in Shoreditch',
    description: "East London's open-air gallery — the walls change weekly, and this route catches the best of them, from curated murals to guerrilla paste-ups.",
    hero_image: img('1487452066049-a710f7296400'),
    default_lat: 51.5245, default_lng: -0.0754, default_zoom: 14,
    brand_color: '#92400e', is_published: true, guide_type: 'route',
    author_name: 'Dele Okafor',
    author_bio: 'East London street artist and muralist. Has painted — and been painted over on — half the walls in this guide.',
    price_cents: 700, currency: 'GBP',
  },
  {
    id: T_NYC, slug: 'nyc-hiphop',
    name: 'Hip Hop New York',
    description: 'From the Bronx block parties that started it all to the Harlem stages that made it legend — the real geography of hip hop, uptown.',
    hero_image: img('1470225620780-dba8ba36b745'),
    default_lat: 40.816, default_lng: -73.94, default_zoom: 12,
    brand_color: '#92400e', is_published: true, guide_type: 'venue',
    author_name: 'Andre Carter',
    author_bio: 'Bronx-born DJ and hip hop historian. Been collecting records and stories uptown since 1989.',
    price_cents: 1200, currency: 'USD',
  },
]);

await insert('locations', [
  {
    id: '50c00001-0000-0000-0000-000000000005', tenant_id: T_SHOREDITCH,
    name: 'Brick Lane', type: 'viewpoint',
    short_description: 'The spine of London street art — every shutter, wall, and doorway is a rotating gallery.',
    description: "Start at the Whitechapel end and walk north. Nothing here stays up longer than a few months, which is the point — the street repaints itself. Look up: the best pieces are above the shopfronts where the buffers don't reach.",
    lat: 51.5217, lng: -0.0714, address: 'Brick Lane, E1', neighbourhood: 'Spitalfields',
    tags: ['street-art', 'murals', 'walk', 'market'], price_level: 1, featured: true, opening_hours: allWeek,
  },
  {
    id: '50c00002-0000-0000-0000-000000000005', tenant_id: T_SHOREDITCH,
    name: 'Village Underground Wall', type: 'viewpoint',
    short_description: "Holywell Lane's giant curated wall — repainted every few weeks by invited artists.",
    description: 'The most prestigious legal wall in London. Village Underground curates who paints it, so the standard is gallery-level and the turnover means you never see the same wall twice. The tube carriages on the roof are studios.',
    lat: 51.5254, lng: -0.08, address: 'Holywell Lane, EC2A', neighbourhood: 'Shoreditch',
    tags: ['street-art', 'mural', 'legal-wall', 'curated'], price_level: 1, featured: true, opening_hours: allWeek,
  },
  {
    id: '50c00003-0000-0000-0000-000000000005', tenant_id: T_SHOREDITCH,
    name: 'Rivington Street', type: 'activity',
    short_description: "Home to some of the area's longest-surviving pieces — including work protected behind perspex.",
    description: 'The courtyard by Cargo holds pieces that have survived a decade — a rarity here. The street between Shoreditch High Street and Curtain Road picks up new stencil work weekly. Check the car park walls on both sides.',
    lat: 51.5262, lng: -0.0797, address: 'Rivington Street, EC2A', neighbourhood: 'Shoreditch',
    tags: ['street-art', 'stencil', 'history'], price_level: 1, featured: false, opening_hours: allWeek,
  },
  {
    id: '50c00004-0000-0000-0000-000000000005', tenant_id: T_SHOREDITCH,
    name: 'Sclater Street Car Park', type: 'viewpoint',
    short_description: 'Paste-ups, tags, and full-wall burners — the rawest corner of the route.',
    description: 'No curation here. The car park walls off Sclater Street are where crews go over each other week after week. Come on a Sunday when the flea market fills the yard and the walls have fresh work from Saturday night.',
    lat: 51.5228, lng: -0.0723, address: 'Sclater Street, E1', neighbourhood: 'Spitalfields',
    tags: ['street-art', 'tags', 'raw', 'market'], price_level: 1, featured: false, opening_hours: allWeek,
  },
  {
    id: '50c00005-0000-0000-0000-000000000005', tenant_id: T_SHOREDITCH,
    name: 'Redchurch Street', type: 'activity',
    short_description: 'Slogan paste-ups between designer boutiques — the gentrification front line, painted.',
    description: "The tension of Shoreditch in one street: text pieces and paste-ups commenting on the boutiques they're stuck next to. Short, dense, and the best place on the route to see how fast the area is changing.",
    lat: 51.524, lng: -0.073, address: 'Redchurch Street, E2', neighbourhood: 'Shoreditch',
    tags: ['street-art', 'paste-up', 'shopping'], price_level: 2, featured: false, opening_hours: allWeek,
  },
  {
    id: '50c00006-0000-0000-0000-000000000005', tenant_id: T_SHOREDITCH,
    name: 'Beigel Bake', type: 'cafe',
    short_description: 'The 24-hour salt beef beigel that ends every Shoreditch walk — artists, cabbies, and clubbers in one queue.',
    description: "Open since 1974 and never closed since. The salt beef beigel with mustard and a gherkin is the canonical end to this route. Cash-friendly, brutally quick queue, no seats worth having — eat it on the walk back down Brick Lane.",
    lat: 51.5246, lng: -0.0717, address: '159 Brick Lane, E1 6SB', neighbourhood: 'Spitalfields',
    tags: ['food', 'bagel', 'institution', 'late-night'], price_level: 1, featured: false,
    opening_hours: Object.fromEntries(Object.keys(allWeek).map((d) => [d, 'open 24h'])),
  },
  {
    id: '60c00001-0000-0000-0000-000000000006', tenant_id: T_NYC,
    name: 'Apollo Theater', type: 'activity',
    short_description: 'The Harlem stage where legends were made — and booed off. Amateur Night still runs.',
    description: 'Every genre passed through the Apollo, and hip hop was no exception. Wednesday Amateur Night is the same brutal, brilliant crowd that launched careers for 90 years. Rub the Tree of Hope stump before you watch anyone perform.',
    lat: 40.81, lng: -73.95, address: '253 W 125th St, Harlem', neighbourhood: 'Harlem',
    tags: ['music', 'venue', 'history', 'amateur-night'], price_level: 2, featured: true,
    opening_hours: { wednesday: '19:30-22:00', thursday: 'varies', friday: 'varies', saturday: 'varies' },
  },
  {
    id: '60c00002-0000-0000-0000-000000000006', tenant_id: T_NYC,
    name: 'The Hip Hop Museum', type: 'activity',
    short_description: 'The Bronx finally has its museum — turntables, tapes, and fifty years of culture at Bronx Point.',
    description: 'Blocks from where Kool Herc ran the party that started everything, the museum covers all four elements: DJing, MCing, breaking, and graffiti. The listening stations alone are worth the ticket. Book ahead on weekends.',
    lat: 40.813, lng: -73.929, address: 'Bronx Point, 610 Exterior St', neighbourhood: 'South Bronx',
    tags: ['museum', 'history', 'culture', 'four-elements'], price_level: 2, featured: true,
    opening_hours: { tuesday: '11:00-17:00', wednesday: '11:00-17:00', thursday: '11:00-17:00', friday: '11:00-18:00', saturday: '10:00-18:00', sunday: '11:00-17:00' },
  },
  {
    id: '60c00003-0000-0000-0000-000000000006', tenant_id: T_NYC,
    name: 'Graffiti Hall of Fame', type: 'viewpoint',
    short_description: 'A schoolyard at 106th & Park where the best writers in the world have painted since 1980.',
    description: 'Founded by Ray "Sting Ray" Rodriguez to give writers a legal wall, the Hall of Fame is repainted by invitation every year. Peer through the gates any day; come during the summer jam to watch pieces go up live.',
    lat: 40.7947, lng: -73.945, address: 'E 106th St & Park Ave', neighbourhood: 'East Harlem',
    tags: ['graffiti', 'legal-wall', 'history'], price_level: 1, featured: false, opening_hours: allWeek,
  },
  {
    id: '60c00004-0000-0000-0000-000000000006', tenant_id: T_NYC,
    name: 'Rucker Park', type: 'activity',
    short_description: "Streetball's cathedral — where hip hop and basketball grew up on the same asphalt.",
    description: "The Entertainer's Basketball Classic made Rucker the crossover point of hip hop and hoops: Jay-Z and Fat Joe ran teams, Kevin Durant dropped 66 here. Summer evenings, the sideline is the show.",
    lat: 40.8296, lng: -73.9362, address: '155th St & Frederick Douglass Blvd', neighbourhood: 'Harlem',
    tags: ['basketball', 'streetball', 'summer', 'culture'], price_level: 1, featured: false, opening_hours: allWeek,
  },
  {
    id: '60c00005-0000-0000-0000-000000000006', tenant_id: T_NYC,
    name: 'Bronx Walk of Fame', type: 'viewpoint',
    short_description: 'Street signs along the Grand Concourse honouring Bronx legends — half of them wrote the hip hop canon.',
    description: 'Look up along the Grand Concourse: each sign is a Bronx native who made it, from Grandmaster Flash to Fat Joe. Start at 161st by the courthouse and walk north — it doubles as a South Bronx architecture tour.',
    lat: 40.8265, lng: -73.9227, address: 'Grand Concourse at E 161st St', neighbourhood: 'South Bronx',
    tags: ['history', 'walk', 'legends'], price_level: 1, featured: false, opening_hours: allWeek,
  },
  {
    id: '60c00006-0000-0000-0000-000000000006', tenant_id: T_NYC,
    name: "Sylvia's", type: 'restaurant',
    short_description: "Harlem's soul food queen since 1962 — every rapper who made it ate here, and the walls prove it.",
    description: 'Sylvia Woods fed Harlem for sixty years and the restaurant is still family-run. Sunday gospel brunch needs a reservation; the smothered chicken and cornbread do not need an introduction. Check the photo wall by the register.',
    lat: 40.8082, lng: -73.9451, address: '328 Malcolm X Blvd', neighbourhood: 'Harlem',
    tags: ['soul-food', 'institution', 'brunch', 'gospel'], price_level: 2, featured: false,
    opening_hours: { monday: '11:00-20:00', tuesday: '11:00-20:00', wednesday: '11:00-20:00', thursday: '11:00-20:00', friday: '11:00-21:00', saturday: '11:00-21:00', sunday: '10:00-19:00' },
  },
]);

await insert('location_images', [
  { location_id: '50c00001-0000-0000-0000-000000000005', url: img('1540678931042-41a977082abf'), alt: 'Dense colourful graffiti wall on Brick Lane', sort_order: 0 },
  { location_id: '50c00002-0000-0000-0000-000000000005', url: img('1565476599063-a9b93037c7f0'), alt: 'Multicoloured tags on the Village Underground wall', sort_order: 0 },
  { location_id: '50c00003-0000-0000-0000-000000000005', url: img('1494026222377-872a605b54ba'), alt: 'Graffiti-covered shutters on Rivington Street', sort_order: 0 },
  { location_id: '50c00004-0000-0000-0000-000000000005', url: img('1517776832751-0a7e6993de03'), alt: 'Stickered and tagged door at Sclater Street', sort_order: 0 },
  { location_id: '50c00005-0000-0000-0000-000000000005', url: img('1576096876569-0cffb1b1268d'), alt: 'Time Eats Everything wall piece on Redchurch Street', sort_order: 0 },
  { location_id: '50c00006-0000-0000-0000-000000000005', url: img('1509440159596-0249088772ff'), alt: 'Fresh bread at Beigel Bake', sort_order: 0 },
  { location_id: '60c00001-0000-0000-0000-000000000006', url: img('1503095396549-807759245b35'), alt: 'Performers silhouetted on a theater stage', sort_order: 0 },
  { location_id: '60c00002-0000-0000-0000-000000000006', url: img('1508700115892-45ecd05ae2ad'), alt: 'Neon music sign on a brick wall', sort_order: 0 },
  { location_id: '60c00003-0000-0000-0000-000000000006', url: img('1508162326105-bb8eac9e4630'), alt: 'Graffiti-painted brick wall at the Hall of Fame', sort_order: 0 },
  { location_id: '60c00004-0000-0000-0000-000000000006', url: img('1519861531473-9200262188bf'), alt: 'Basketball on a wet outdoor court', sort_order: 0 },
  { location_id: '60c00005-0000-0000-0000-000000000006', url: img('1449824913935-59a10b8d2000'), alt: 'New York street canyon with taxis', sort_order: 0 },
  { location_id: '60c00006-0000-0000-0000-000000000006', url: img('1544025162-d76694265947'), alt: 'Soul food platter with ribs and sides', sort_order: 0 },
]);

await insert('reviews', [
  { location_id: '50c00001-0000-0000-0000-000000000005', author: 'Hannah W.', rating: 5, body: "Walked it twice in one weekend and half the walls had already changed. Dele's notes on who painted what made it." },
  { location_id: '50c00002-0000-0000-0000-000000000005', author: 'Marco T.', rating: 5, body: 'Caught an artist mid-repaint on the big wall. Stood there for an hour.' },
  { location_id: '50c00006-0000-0000-0000-000000000005', author: 'Josh P.', rating: 4, body: 'Salt beef beigel at 2am after the walk. Perfect ending.' },
  { location_id: '60c00001-0000-0000-0000-000000000006', author: 'Denise R.', rating: 5, body: 'Amateur Night was electric — the crowd is the real judge, exactly like Andre says.' },
  { location_id: '60c00002-0000-0000-0000-000000000006', author: 'Kwame A.', rating: 5, body: 'The listening stations had me in there for three hours. Fifty years of history done right.' },
  { location_id: '60c00006-0000-0000-0000-000000000006', author: 'Lauren B.', rating: 5, body: "Gospel brunch at Sylvia's — book ahead, thank me later. The cornbread is not a side, it's the point." },
]);

console.log('done');
