// Mapbox Search Box API — countries, regions, cities, neighbourhoods, and
// landmarks/POIs. Replaces the legacy `mapbox.places` geocoder, which has
// poor POI coverage (searches like "Eiffel Tower" or "Statue of Liberty"
// never resolved) and skews results toward the US on ambiguous names.

export type PlaceType = 'country' | 'region' | 'place' | 'locality' | 'neighborhood' | 'poi';

export type GeocodeResult = {
  id: string;
  name: string;
  placeName: string;
  lat: number;
  lng: number;
  bbox: [number, number, number, number] | null;
  placeType: PlaceType;
};

const PLACE_TYPE_LABEL: Record<PlaceType, string> = {
  country: 'Country',
  region: 'Region',
  place: 'City',
  locality: 'Locality',
  neighborhood: 'Neighbourhood',
  poi: 'Landmark',
};

export async function geocodePlaces(query: string, limit = 5): Promise<GeocodeResult[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token || !query.trim()) return [];
  try {
    const res = await fetch(
      `https://api.mapbox.com/search/searchbox/v1/forward?q=${encodeURIComponent(query)}` +
        // Include country/region so searching a country (e.g. "Georgia",
        // "Japan") surfaces the place itself — travellers search whole
        // countries and regions, not just cities and POIs.
        `&access_token=${token}&limit=${limit}&types=country,region,place,locality,neighborhood,poi`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.features ?? []).map(
      (f: {
        properties: {
          mapbox_id: string;
          name: string;
          place_formatted?: string;
          full_address?: string;
          feature_type: PlaceType;
          bbox?: [number, number, number, number];
        };
        geometry: { coordinates: [number, number] };
      }) => {
        const type = f.properties.feature_type ?? 'poi';
        return {
          id: f.properties.mapbox_id,
          name: f.properties.name,
          placeName: f.properties.full_address || f.properties.place_formatted || PLACE_TYPE_LABEL[type],
          lng: f.geometry.coordinates[0],
          lat: f.geometry.coordinates[1],
          bbox: f.properties.bbox ?? null,
          placeType: type,
        };
      }
    );
  } catch {
    return [];
  }
}
