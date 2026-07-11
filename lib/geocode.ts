// Mapbox forward geocoding — cities, landmarks, neighbourhoods.

export type GeocodeResult = {
  id: string;
  name: string;
  placeName: string;
  lat: number;
  lng: number;
  bbox: [number, number, number, number] | null;
};

export async function geocodePlaces(query: string, limit = 5): Promise<GeocodeResult[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token || !query.trim()) return [];
  try {
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json` +
        `?access_token=${token}&limit=${limit}&types=place,locality,neighborhood,poi`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.features ?? []).map(
      (f: {
        id: string;
        text: string;
        place_name: string;
        center: [number, number];
        bbox?: [number, number, number, number];
      }) => ({
        id: f.id,
        name: f.text,
        placeName: f.place_name,
        lng: f.center[0],
        lat: f.center[1],
        bbox: f.bbox ?? null,
      })
    );
  } catch {
    return [];
  }
}
