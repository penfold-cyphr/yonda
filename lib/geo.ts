import type { Tenant } from '@/types/database';

export type Camera =
  | { bounds: [[number, number], [number, number]] }
  | { center: [number, number]; zoom: number };

/** Bounding box around a set of tenants. */
export function tenantsBounds(ts: Tenant[]): [[number, number], [number, number]] {
  const lngs = ts.map((t) => t.default_lng);
  const lats = ts.map((t) => t.default_lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

export function cameraFor(ts: Tenant[]): Camera {
  if (ts.length === 1) {
    return { center: [ts[0].default_lng, ts[0].default_lat], zoom: 11 };
  }
  return { bounds: tenantsBounds(ts) };
}

/** Squared degree distance — fine for sorting nearby guides. */
export function sqDist(aLng: number, aLat: number, bLng: number, bLat: number) {
  const dx = aLng - bLng;
  const dy = aLat - bLat;
  return dx * dx + dy * dy;
}

export function prettyDestination(slug: string | null | undefined): string | null {
  if (!slug) return null;
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
