// Local (pre-account) guide ownership. Account creation is deferred to first
// payment — until then, unlocked guides live in localStorage and are merged
// into Supabase user metadata after sign-in.

const KEY = 'yndr_guides';

export function getLocalGuides(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function addLocalGuide(slug: string): string[] {
  const guides = getLocalGuides();
  const next = guides.includes(slug) ? guides : [...guides, slug];
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}

export function mergeGuides(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b]));
}
