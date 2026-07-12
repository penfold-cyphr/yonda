// Proximity-unlock state for Route Guide stops. A stop is "unlocked" once the
// traveler has physically been within range of it — persisted locally so it
// survives closing/reopening the overlay (mirrors lib/guides.ts's pattern).

const KEY_PREFIX = 'yndr_unlocked_';

export const UNLOCK_RADIUS_METERS = 50;

function key(tenantSlug: string) {
  return KEY_PREFIX + tenantSlug;
}

export function getUnlockedLocations(tenantSlug: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(key(tenantSlug)) ?? '[]');
  } catch {
    return [];
  }
}

export function unlockLocation(tenantSlug: string, locationId: string): string[] {
  const unlocked = getUnlockedLocations(tenantSlug);
  const next = unlocked.includes(locationId) ? unlocked : [...unlocked, locationId];
  try { localStorage.setItem(key(tenantSlug), JSON.stringify(next)); } catch {}
  return next;
}

/** Haversine distance in meters between two lat/lng points. */
export function distanceMeters(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
