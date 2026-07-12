'use client';

import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { GuideCard } from './GuideCard';
import { TypeFilterBar } from './TypeFilterBar';
import { prettyDestination } from '@/lib/geo';
import type { Tenant } from '@/types/database';

type Props = {
  tenants: Tenant[];
  /** Owned guides for the signed-in user — empty when logged out. */
  myGuides: Tenant[];
  activeType: string | null;
  onTypeChange: (type: string | null) => void;
  onOpenGuide: (tenant: Tenant) => void;
  onExploreDestination: (tenants: Tenant[], label: string) => void;
  /** 'explore' shows the curated rails; 'area' shows the map-viewport list —
      same overlay panel, shared with the map's own "guides in this area". */
  mode: 'explore' | 'area';
  /** True when the panel is fully open (view === 'cards') rather than
      resting as a peek strip — controls header clearance for the fixed
      map/list toggle button, which only overlaps content in the open state. */
  expanded: boolean;
  areaGuides: Tenant[];
  focusedSlug: string | null;
  onFocusGuide: (tenant: Tenant) => void;
  onShowAllInArea: () => void;
};

export function Landing({
  tenants,
  myGuides,
  activeType,
  onTypeChange,
  onOpenGuide,
  onExploreDestination,
  mode,
  expanded,
  areaGuides,
  focusedSlug,
  onFocusGuide,
  onShowAllInArea,
}: Props) {
  const myGuideSlugs = useMemo(() => new Set(myGuides.map((t) => t.slug)), [myGuides]);

  const filtered = useMemo(() => {
    if (activeType === 'saved') return tenants.filter((t) => myGuideSlugs.has(t.slug));
    return activeType ? tenants.filter((t) => t.guide_type === activeType) : tenants;
  }, [tenants, activeType, myGuideSlugs]);

  const featured = useMemo(
    () => [...filtered].filter((t) => t.hero_image).slice(0, 6),
    [filtered]
  );

  const destinations = useMemo(() => {
    const groups = new Map<string, Tenant[]>();
    for (const t of filtered) {
      if (!t.destination) continue;
      groups.set(t.destination, [...(groups.get(t.destination) ?? []), t]);
    }
    return [...groups.entries()];
  }, [filtered]);

  const newest = useMemo(
    () =>
      [...filtered]
        .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
        .slice(0, 6),
    [filtered]
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-stone-50">
      {/* Header — just the type filter (search and the back-to-explore
          button both live on the map's own header now, which peeks through
          above this panel; the map/list toggle itself is fixed above this,
          in DiscoverClient). The fully-open state needs extra top clearance
          so the toggle button doesn't overlap the chips — the peek strip
          sits well below it, so it only needs the drag handle's own space. */}
      <div
        className={`sticky top-0 z-20 bg-stone-50/95 backdrop-blur px-4 pb-3 ${
          expanded ? 'pt-[4.75rem]' : 'pt-1'
        }`}
      >
        <TypeFilterBar active={activeType} onChange={onTypeChange} className="-mx-4 px-4" />
      </div>

      {mode === 'area' ? (
        <div className="pb-36 pt-2">
          {areaGuides.length === 0 ? (
            <div className="text-center py-16 px-4">
              <p className="text-sm text-stone-500 mb-3">No guides in this area yet.</p>
              {filtered.length > 0 && (
                <button
                  onClick={onShowAllInArea}
                  className="text-sm font-medium text-stone-900 underline underline-offset-4"
                >
                  Show all {filtered.length} guides
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-1 px-3">
              {areaGuides.map((t) => (
                <li key={t.slug}>
                  <GuideCard
                    tenant={t}
                    active={focusedSlug === t.slug}
                    onClick={() => onFocusGuide(t)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="pb-36">
          {/* My guides — always first, unaffected by the type filter */}
          {myGuides.length > 0 && (
            <Rail title="My guides">
              {myGuides.map((t) => (
                <GuideCard key={t.slug} tenant={t} variant="rail" onClick={() => onOpenGuide(t)} />
              ))}
            </Rail>
          )}

          {filtered.length === 0 ? (
            <p className="text-center text-sm text-stone-400 py-16">No guides match that filter yet.</p>
          ) : (
            <>
              {featured.length > 0 && (
                <Rail title="Featured guides">
                  {featured.map((t) => (
                    <GuideCard key={t.slug} tenant={t} variant="rail" onClick={() => onOpenGuide(t)} />
                  ))}
                </Rail>
              )}

              {destinations.map(([slug, ts]) => (
                <Rail
                  key={slug}
                  title={`Explore ${prettyDestination(slug)}`}
                  onMore={() => onExploreDestination(ts, prettyDestination(slug)!)}
                >
                  {ts.map((t) => (
                    <GuideCard key={t.slug} tenant={t} variant="rail" onClick={() => onOpenGuide(t)} />
                  ))}
                </Rail>
              ))}

              {newest.length > 0 && (
                <Rail title="New from locals">
                  {newest.map((t) => (
                    <GuideCard key={t.slug} tenant={t} variant="rail" onClick={() => onOpenGuide(t)} />
                  ))}
                </Rail>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Rail({
  title,
  onMore,
  children,
}: {
  title: string;
  onMore?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6">
      <div className="flex items-center justify-between px-4 mb-3">
        <h2 className="font-serif text-lg font-semibold text-stone-900">{title}</h2>
        {onMore && (
          <button
            onClick={onMore}
            className="flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900"
          >
            Map view
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 scroll-pl-4 snap-x">{children}</div>
    </section>
  );
}
