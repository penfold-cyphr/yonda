import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ItineraryContent as ItineraryView } from '../../plan/ItineraryView';
import type { Itinerary } from '@/types/database';

type LocationRow = {
  id: string; name: string; type: string; neighbourhood: string | null;
  short_description: string | null; address: string | null; lat: number; lng: number;
  location_images: { url: string; alt: string; sort_order: number }[];
};

export default async function SharedItineraryPage({
  params,
}: {
  params: Promise<{ tenantSlug: string; shareSlug: string }>;
}) {
  const { tenantSlug, shareSlug } = await params;
  const supabase = await createClient();

  const { data: rawItinerary } = await supabase
    .from('itineraries')
    .select('*')
    .eq('share_slug', shareSlug)
    .single();

  const itinerary = rawItinerary as Itinerary | null;
  if (!itinerary) notFound();

  const stopLocationIds = (itinerary.stops as Array<{ locationId: string }>).map((s) => s.locationId);

  const { data: rawLocations } = await supabase
    .from('locations')
    .select('id, name, type, neighbourhood, short_description, address, lat, lng, location_images(url, alt, sort_order)')
    .in('id', stopLocationIds);

  const locations = (rawLocations ?? []) as unknown as LocationRow[];
  const locMap = new Map(locations.map((l) => [l.id, l]));

  const hydratedStops = (itinerary.stops as Array<{
    locationId: string;
    suggestedTime: string;
    durationMinutes: number;
    reasoning: string;
  }>).map((stop) => {
    const loc = locMap.get(stop.locationId);
    if (!loc) return null;
    const sortedImages = [...(loc.location_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    return {
      ...stop,
      location: {
        id: loc.id,
        name: loc.name,
        type: loc.type,
        neighbourhood: loc.neighbourhood,
        short_description: loc.short_description,
        address: loc.address,
        lat: loc.lat,
        lng: loc.lng,
        primaryImage: sortedImages[0]?.url ?? null,
        imageAlt: sortedImages[0]?.alt ?? loc.name,
      },
    };
  }).filter(Boolean);

  const viewData = {
    id: itinerary.id,
    shareSlug: itinerary.share_slug,
    summary: itinerary.summary,
    travelMode: itinerary.travel_mode as 'walking' | 'driving' | 'cycling',
    stops: hydratedStops as Parameters<typeof ItineraryView>[0]['itinerary']['stops'],
    route: null,
  };

  return (
    <ItineraryView
      tenantSlug={tenantSlug}
      itinerary={viewData}
      activeStopIndex={null}
      onStopFocus={() => {}}
      onReset={() => {}}
    />
  );
}
