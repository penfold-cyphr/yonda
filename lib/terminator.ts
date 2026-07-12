// Solar day/night terminator — the great-circle boundary between the lit
// and dark hemispheres, computed from actual sun position (not the
// viewer's local clock). Standard low-precision solar position formulas,
// good to a fraction of a degree — plenty for a map overlay. Same approach
// as the common "Leaflet.Terminator" plugin.

function solarDeclinationDeg(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = (date.getTime() - start) / 86400000;
  return -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
}

function subsolarLngDeg(date: Date): number {
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  return -(utcHours - 12) * 15;
}

/** GeoJSON polygon covering the current night hemisphere. */
export function terminatorPolygon(date: Date = new Date()): GeoJSON.Feature<GeoJSON.Polygon> {
  const declDeg = solarDeclinationDeg(date);
  const declRad = (declDeg * Math.PI) / 180;
  const subsolarLng = subsolarLngDeg(date);

  const ring: [number, number][] = [];
  for (let lng = -180; lng <= 180; lng += 2) {
    const hourAngleRad = ((lng - subsolarLng) * Math.PI) / 180;
    const lat =
      Math.abs(declDeg) < 1e-6
        ? 0
        : (Math.atan(-Math.cos(hourAngleRad) / Math.tan(declRad)) * 180) / Math.PI;
    ring.push([lng, lat]);
  }

  // Close the ring around whichever pole sits in the night hemisphere —
  // northern winter (negative declination) puts the north pole in the dark.
  const nightPoleLat = declDeg >= 0 ? -90 : 90;
  ring.push([180, nightPoleLat]);
  ring.push([-180, nightPoleLat]);
  ring.push(ring[0]);

  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}
