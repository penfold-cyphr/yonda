// The Split — how every guide sale is divided. Published on /impact (Phase 4);
// these numbers are the product, don't change them casually.

export const SPLIT = {
  author: 0.8,
  project: 0.1,
  platform: 0.1,
} as const;

export type PurchaseSplit = {
  author_cents: number;
  project_cents: number;
  platform_cents: number;
};

export function computeSplit(totalCents: number): PurchaseSplit {
  const project_cents = Math.round(totalCents * SPLIT.project);
  const platform_cents = Math.round(totalCents * SPLIT.platform);
  // Author absorbs rounding so the three parts always sum to the total.
  return {
    author_cents: totalCents - project_cents - platform_cents,
    project_cents,
    platform_cents,
  };
}

/** Round-up target: next whole unit of currency (e.g. £7 → £8, £7.50 → £8). */
export function roundUpTarget(cents: number): number {
  const next = Math.ceil(cents / 100) * 100;
  return next === cents ? cents + 100 : next;
}
