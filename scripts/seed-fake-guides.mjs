// Seeds 120 fake tenants spread across ~24 cities worldwide, for testing
// map/search browsing UX and performance at scale (pin clustering, panel
// scroll, filter speed) — not meant to be realistic editorial content.
// Run: node scripts/seed-fake-guides.mjs   (reads .env.local)
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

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
  console.log(table, rows.length, res.status, res.ok ? 'ok' : await res.text());
}

const CITIES = [
  { name: 'Tokyo', slug: 'tokyo', lat: 35.6762, lng: 139.6503, currency: 'JPY' },
  { name: 'Osaka', slug: 'osaka', lat: 34.6937, lng: 135.5023, currency: 'JPY' },
  { name: 'Seoul', slug: 'seoul', lat: 37.5665, lng: 126.978, currency: 'KRW' },
  { name: 'Bangkok', slug: 'bangkok', lat: 13.7563, lng: 100.5018, currency: 'USD' },
  { name: 'Singapore', slug: 'singapore', lat: 1.3521, lng: 103.8198, currency: 'USD' },
  { name: 'Mumbai', slug: 'mumbai', lat: 19.076, lng: 72.8777, currency: 'USD' },
  { name: 'Dubai', slug: 'dubai', lat: 25.2048, lng: 55.2708, currency: 'USD' },
  { name: 'Istanbul', slug: 'istanbul', lat: 41.0082, lng: 28.9784, currency: 'EUR' },
  { name: 'Cairo', slug: 'cairo', lat: 30.0444, lng: 31.2357, currency: 'USD' },
  { name: 'Cape Town', slug: 'cape-town', lat: -33.9249, lng: 18.4241, currency: 'USD' },
  { name: 'Nairobi', slug: 'nairobi', lat: -1.2921, lng: 36.8219, currency: 'USD' },
  { name: 'Lagos', slug: 'lagos', lat: 6.5244, lng: 3.3792, currency: 'USD' },
  { name: 'London', slug: 'london', lat: 51.5074, lng: -0.1278, currency: 'GBP' },
  { name: 'Paris', slug: 'paris', lat: 48.8566, lng: 2.3522, currency: 'EUR' },
  { name: 'Berlin', slug: 'berlin', lat: 52.52, lng: 13.405, currency: 'EUR' },
  { name: 'Lisbon', slug: 'lisbon', lat: 38.7223, lng: -9.1393, currency: 'EUR' },
  { name: 'Barcelona', slug: 'barcelona', lat: 41.3874, lng: 2.1686, currency: 'EUR' },
  { name: 'Rome', slug: 'rome', lat: 41.9028, lng: 12.4964, currency: 'EUR' },
  { name: 'New York', slug: 'new-york', lat: 40.7128, lng: -74.006, currency: 'USD' },
  { name: 'Los Angeles', slug: 'los-angeles', lat: 34.0522, lng: -118.2437, currency: 'USD' },
  { name: 'Mexico City', slug: 'mexico-city', lat: 19.4326, lng: -99.1332, currency: 'USD' },
  { name: 'Bogotá', slug: 'bogota', lat: 4.711, lng: -74.0721, currency: 'USD' },
  { name: 'Rio de Janeiro', slug: 'rio-de-janeiro', lat: -22.9068, lng: -43.1729, currency: 'USD' },
  { name: 'Sydney', slug: 'sydney', lat: -33.8688, lng: 151.2093, currency: 'USD' },
];

const TYPES = ['location', 'route', 'geo'];

const LOCATION_TEMPLATES = [
  'Hidden Gems of {city}', '{city} Like a Local', 'The Real {city}', 'Off the Grid in {city}',
  '{city} After Dark',
];
const ROUTE_TEMPLATES = [
  '{city} Street Food Trail', 'Walking {city}’s Old Town', '{city} Market Crawl',
  'The {city} Coffee Route', '{city} by Bike',
];
const GEO_TEMPLATES = [
  '{city} Photo Challenge', '{city} Scavenger Hunt', 'Best Views in {city}',
  '{city} Landmark Trivia', '{city} Rooftop Quest',
];

const AUTHORS = [
  'Maya Chen', 'Jonas Weber', 'Amara Okafor', 'Lucas Silva', 'Priya Nair', 'Tom Fletcher',
  'Elif Yildiz', 'Noah Kim', 'Sofia Rossi', 'Kwabena Mensah', 'Isla MacLeod', 'Diego Fernández',
];

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function jitter(v, deg) {
  return v + (Math.random() - 0.5) * deg;
}

const tenants = [];
let counter = 0;
for (const city of CITIES) {
  for (let i = 0; i < 5; i++) {
    const type = TYPES[counter % TYPES.length];
    const templates = type === 'location' ? LOCATION_TEMPLATES : type === 'route' ? ROUTE_TEMPLATES : GEO_TEMPLATES;
    const template = templates[i % templates.length];
    const name = template.replace('{city}', city.name);
    const slug = `fake-${slugify(city.slug)}-${slugify(name)}-${counter}`;
    tenants.push({
      id: randomUUID(),
      slug,
      name,
      description: `A ${type} guide covering ${city.name} — seeded test data for map and search browsing.`,
      hero_image: null,
      default_lat: jitter(city.lat, 0.35),
      default_lng: jitter(city.lng, 0.35),
      default_zoom: 12,
      is_published: true,
      guide_type: type,
      author_name: AUTHORS[counter % AUTHORS.length],
      price_cents: 300 + (counter % 12) * 100,
      currency: city.currency,
      destination: city.slug,
    });
    counter++;
  }
}

console.log(`Generated ${tenants.length} fake tenants across ${CITIES.length} cities.`);

// Insert in batches to stay under any request-size limits.
const BATCH = 40;
for (let i = 0; i < tenants.length; i += BATCH) {
  await insert('tenants', tenants.slice(i, i + BATCH));
}

console.log('done');
