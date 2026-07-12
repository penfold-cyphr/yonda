import { createClient } from '@/lib/supabase/server';
import { DiscoverClient } from './DiscoverClient';
import type { Tenant } from '@/types/database';

const MOCK_TENANTS: Tenant[] = [
  {
    id: 'a1b2c3d4-0000-0000-0000-000000000001',
    slug: 'barbados',
    name: 'Barbados',
    description: 'The real Barbados — pink-sand beaches, rum shops, proper fish cutters, and the places visitors rarely find.',
    default_lat: 13.1939,
    default_lng: -59.5432,
    default_zoom: 11,
    brand_color: '#92400e',
    is_published: true,
    guide_type: 'location',
    author_name: 'Marcus Reid',
    author_bio: 'Barbadian travel writer and rum shop regular. Born in St. Philip, now based in Bridgetown.',
    author_avatar: null,
    hero_image: null,
    map_style: null,
    price_cents: 900,
    currency: 'GBP',
    created_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'a1b2c3d4-0000-0000-0000-000000000002',
    slug: 'speightstown-food',
    name: 'Foodie Tour of Speightstown',
    description: "The north's fishing town has the best-kept food secret on the island — fresh catch, Georgian delis, and rum bars on stilts over the water.",
    default_lat: 13.2518,
    default_lng: -59.6413,
    default_zoom: 14,
    brand_color: '#92400e',
    is_published: true,
    guide_type: 'route',
    author_name: 'Alicia Brathwaite',
    author_bio: 'Food writer and founder of Taste Barbados. Has eaten at every rum shop on the west coast — twice.',
    author_avatar: null,
    hero_image: null,
    map_style: null,
    price_cents: 600,
    currency: 'GBP',
    created_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'a1b2c3d4-0000-0000-0000-000000000003',
    slug: 'east-coast-hiking',
    name: 'Hiking the East Coast',
    description: 'The Atlantic side of Barbados — cliff walks, empty beaches, ancient forest, and pottery villages that tourists never reach.',
    default_lat: 13.2000,
    default_lng: -59.5300,
    default_zoom: 11,
    brand_color: '#92400e',
    is_published: true,
    guide_type: 'geo',
    author_name: 'Jerome Springer',
    author_bio: 'Trail runner and nature guide. Has mapped every walkable path on the Atlantic coast over the past decade.',
    author_avatar: null,
    hero_image: null,
    map_style: null,
    price_cents: 600,
    currency: 'GBP',
    created_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 'a1b2c3d4-0000-0000-0000-000000000004',
    slug: 'cropover',
    name: 'On the Road for Cropover',
    description: "Barbados's carnival season runs from May to Kadooment Day in August — calypso finals, 4am paint jams, and 40,000 people in costume on Spring Garden.",
    default_lat: 13.1100,
    default_lng: -59.6200,
    default_zoom: 13,
    brand_color: '#92400e',
    is_published: true,
    guide_type: 'location',
    author_name: 'Nia Alleyne',
    author_bio: 'Culture journalist and Cropover veteran. Covered every Kadooment Day since 2008 for the Nation newspaper.',
    author_avatar: null,
    hero_image: null,
    map_style: null,
    price_cents: 600,
    currency: 'GBP',
    created_at: '2024-01-01T00:00:00Z',
  },
];

export default async function RootPage() {
  let tenants: Tenant[] = [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from('tenants')
      .select('*')
      .eq('is_published', true)
      .order('name');
    tenants = (data ?? []) as Tenant[];
  } catch {
    // fall through to mock data
  }

  if (tenants.length === 0) tenants = MOCK_TENANTS;

  return <DiscoverClient tenants={tenants} />;
}
