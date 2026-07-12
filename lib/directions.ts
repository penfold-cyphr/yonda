// Mapbox Directions — road-following route geometry through a sequence of
// stops. Mirrors the server-side fetchDirections in app/api/itinerary/route.ts,
// but runs client-side (public token) for the Route Guide map path.

export type DirectionsRoute = {
  geometry: GeoJSON.LineString;
  distanceMeters: number;
  durationSeconds: number;
};

export async function fetchWalkingRoute(
  coordinates: Array<[number, number]>
): Promise<DirectionsRoute | null> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token || coordinates.length < 2) return null;

  // Mapbox caps non-driving profiles at 25 waypoints per request.
  const coords = coordinates.slice(0, 25);
  const coordsStr = coords.map((c) => `${c[0]},${c[1]}`).join(';');
  const url =
    `https://api.mapbox.com/directions/v5/mapbox/walking/${coordsStr}` +
    `?geometries=geojson&overview=full&access_token=${token}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const route = data.routes?.[0];
    if (!route) return null;
    return {
      geometry: route.geometry,
      distanceMeters: route.distance,
      durationSeconds: route.duration,
    };
  } catch {
    return null;
  }
}
