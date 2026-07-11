'use client';

import { useMemo } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { GuideCard } from './GuideCard';
import { TypeFilterBar } from './TypeFilterBar';
import { prettyDestination } from '@/lib/geo';
import type { Tenant } from '@/types/database';

type Props = {
  tenants: Tenant[];
  activeType: string | null;
  onTypeChange: (type: string | null) => void;
  onOpenSearch: () => void;
  onOpenGuide: (tenant: Tenant) => void;
  onExploreDestination: (tenants: Tenant[], label: string) => void;
};

export function Landing({
  tenants,
  activeType,
  onTypeChange,
  onOpenSearch,
  onOpenGuide,
  onExploreDestination,
}: Props) {
  const filtered = useMemo(
    () => (activeType ? tenants.filter((t) => t.guide_type === activeType) : tenants),
    [tenants, activeType]
  );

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
    <div className="h-full overflow-y-auto overscroll-contain bg-stone-50">
      {/* Header — search pill */}
      <div className="sticky top-0 z-20 bg-stone-50/95 backdrop-blur px-4 pt-4 pb-3">
        <button
          onClick={onOpenSearch}
          className="w-full flex items-center gap-3 bg-white rounded-full px-5 py-3.5 shadow-md border border-stone-100 text-left"
        >
          <Search className="w-4 h-4 text-stone-500 shrink-0" />
          <span className="text-sm text-stone-500">Where to?</span>
        </button>
        <TypeFilterBar active={activeType} onChange={onTypeChange} className="mt-3 -mx-4 px-4" />
      </div>

      <div className="pb-36">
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
