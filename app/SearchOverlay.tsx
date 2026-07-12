'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import { motion, useMotionValue, animate, PanInfo } from 'framer-motion';
import { ArrowLeft, Search, Clock, Navigation, Globe, Building2, Landmark } from 'lucide-react';
import { geocodePlaces, type GeocodeResult, type PlaceType } from '@/lib/geocode';
import { cameraFor, prettyDestination, type Camera } from '@/lib/geo';
import type { Tenant } from '@/types/database';

type RecentSearch = { label: string; camera: Camera };

const RECENTS_KEY = 'yndr_recent_searches';

function getRecents(): RecentSearch[] {
  try {
    return JSON.parse(localStorage.getItem(RECENTS_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function pushRecent(r: RecentSearch) {
  const next = [r, ...getRecents().filter((x) => x.label !== r.label)].slice(0, 5);
  try { localStorage.setItem(RECENTS_KEY, JSON.stringify(next)); } catch {}
}

// Country gets its own icon; region/place/locality/neighborhood read as
// "city"-ish; a poi (named venue, monument, park…) reads as a landmark.
function iconForPlaceType(type: PlaceType) {
  if (type === 'country') return Globe;
  if (type === 'poi') return Landmark;
  return Building2;
}

type Props = {
  tenants: Tenant[];
  onClose: () => void;
  onSelectPlace: (camera: Camera, label: string) => void;
  onSelectGuide: (tenant: Tenant) => void;
  onNearby: () => void;
};

// Sheet snap points — card top as a fraction of viewport height
function getSnapY(state: 'tall' | 'half') {
  const h = typeof window !== 'undefined' ? window.innerHeight : 700;
  return state === 'tall' ? h * 0.1 : h * 0.5;
}

export function SearchOverlay({ tenants, onClose, onSelectPlace, onSelectGuide, onNearby }: Props) {
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<GeocodeResult[]>([]);
  const [recents, setRecents] = useState<RecentSearch[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Draggable sheet — opens at 90%, snaps at 90% / 50%, drag down to dismiss
  const y = useMotionValue(typeof window !== 'undefined' ? window.innerHeight : 700);
  useEffect(() => {
    animate(y, getSnapY('tall'), { type: 'spring', stiffness: 380, damping: 40 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function dismiss() {
    animate(y, window.innerHeight, { type: 'spring', stiffness: 380, damping: 42 }).then(onClose);
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const current = y.get();
    const h = window.innerHeight;
    const velocity = info.velocity.y;
    if (velocity > 500 || current > h * 0.72) {
      dismiss();
      return;
    }
    let target: 'tall' | 'half' = 'tall';
    if (velocity > 300) target = 'half';
    else if (velocity < -300) target = 'tall';
    else target = Math.abs(current - getSnapY('tall')) <= Math.abs(current - getSnapY('half')) ? 'tall' : 'half';
    animate(y, getSnapY(target), { type: 'spring', stiffness: 350, damping: 35 });
  }

  useEffect(() => setRecents(getRecents()), []);

  // Debounced geocoding
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = query.trim();
    if (q.length < 2) {
      setPlaces([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setPlaces(await geocodePlaces(q));
    }, 250);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const guideMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return tenants
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          (t.description ?? '').toLowerCase().includes(q) ||
          (t.author_name ?? '').toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [tenants, query]);

  // Popular destinations — grouped from loaded tenants
  const destinations = useMemo(() => {
    const groups = new Map<string, Tenant[]>();
    for (const t of tenants) {
      const d = t.destination ?? null;
      if (!d) continue;
      groups.set(d, [...(groups.get(d) ?? []), t]);
    }
    return [...groups.entries()];
  }, [tenants]);

  function selectPlace(camera: Camera, label: string) {
    pushRecent({ label, camera });
    onSelectPlace(camera, label);
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col">
      {/* Scrim — tap to dismiss */}
      <motion.div
        className="absolute inset-0 bg-stone-900/40 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        onClick={dismiss}
      />

      {/* Search bar — matches the landing pill's size exactly so it doesn't jump */}
      <div className="relative z-10 px-4 pt-4">
        <div className="flex items-center gap-3 bg-white rounded-full px-5 py-3.5 shadow-xl border border-stone-100">
          <button onClick={dismiss} className="shrink-0" aria-label="Close search">
            <ArrowLeft className="w-4 h-4 text-stone-500" />
          </button>
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city, landmark, or guide…"
            className="flex-1 bg-transparent text-sm text-stone-900 placeholder:text-stone-400 outline-none"
          />
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
        </div>
      </div>

      {/* Results sheet — opens at 90%, snaps 90% / 50%, drag down to dismiss */}
      <motion.div
        className="absolute left-0 right-0 bottom-0 z-10 flex flex-col bg-white rounded-t-3xl shadow-2xl"
        style={{ top: y }}
      >
        {/* Drag handle */}
        <motion.div
          className="pt-3 pb-2 flex justify-center cursor-grab active:cursor-grabbing touch-none shrink-0"
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          onDrag={(_, info) => {
            const next = y.get() + info.delta.y;
            if (next >= 0) y.set(next);
          }}
          onDragEnd={onDragEnd}
          dragElastic={0}
        >
          <div className="w-10 h-1 rounded-full bg-stone-200" />
        </motion.div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-8">
        {query.trim().length < 2 ? (
          <>
            {/* Nearby — quick action, geolocates and opens the map */}
            <button
              onClick={onNearby}
              className="w-full flex items-center gap-3 py-2.5 text-left mb-2"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                <Navigation className="w-4 h-4 text-amber-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-stone-900">Nearby</p>
                <p className="text-xs text-stone-400">Guides around you</p>
              </div>
            </button>

            {/* Recents */}
            {recents.length > 0 && (
              <section className="mb-6">
                <h2 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">
                  Recent searches
                </h2>
                {recents.map((r) => (
                  <button
                    key={r.label}
                    onClick={() => selectPlace(r.camera, r.label)}
                    className="w-full flex items-center gap-3 py-2.5 text-left"
                  >
                    <div className="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4 text-stone-400" />
                    </div>
                    <span className="text-sm text-stone-800 truncate">{r.label}</span>
                  </button>
                ))}
              </section>
            )}

            {/* Popular destinations */}
            {destinations.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">
                  Popular destinations
                </h2>
                {destinations.map(([slug, ts]) => (
                  <button
                    key={slug}
                    onClick={() => selectPlace(cameraFor(ts), prettyDestination(slug)!)}
                    className="w-full flex items-center gap-3 py-2.5 text-left"
                  >
                    <div className="relative w-9 h-9 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                      {ts[0].hero_image && (
                        <Image src={ts[0].hero_image} alt="" fill sizes="36px" className="object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-900">{prettyDestination(slug)}</p>
                      <p className="text-xs text-stone-400">
                        {ts.length} guide{ts.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </section>
            )}
          </>
        ) : (
          <>
            {/* Places */}
            {places.length > 0 && (
              <section className="mb-5">
                <h2 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Places</h2>
                {places.map((p) => {
                  const PlaceIcon = iconForPlaceType(p.placeType);
                  return (
                    <button
                      key={p.id}
                      onClick={() =>
                        selectPlace(
                          p.bbox
                            ? { bounds: [[p.bbox[0], p.bbox[1]], [p.bbox[2], p.bbox[3]]] }
                            : { center: [p.lng, p.lat], zoom: 12 },
                          p.name
                        )
                      }
                      className="w-full flex items-center gap-3 py-2.5 text-left"
                    >
                      <div className="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center shrink-0">
                        <PlaceIcon className="w-4 h-4 text-stone-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate">{p.name}</p>
                        <p className="text-xs text-stone-400 truncate">{p.placeName}</p>
                      </div>
                    </button>
                  );
                })}
              </section>
            )}

            {/* Guides */}
            {guideMatches.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">Guides</h2>
                {guideMatches.map((t) => (
                  <button
                    key={t.slug}
                    onClick={() => onSelectGuide(t)}
                    className="w-full flex items-center gap-3 py-2.5 text-left"
                  >
                    <div className="relative w-9 h-9 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                      {t.hero_image && (
                        <Image src={t.hero_image} alt="" fill sizes="36px" className="object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-900 truncate">{t.name}</p>
                      {t.author_name && <p className="text-xs text-stone-400">by {t.author_name}</p>}
                    </div>
                  </button>
                ))}
              </section>
            )}

            {places.length === 0 && guideMatches.length === 0 && (
              <p className="text-center text-sm text-stone-400 py-10">No results for “{query}”.</p>
            )}
          </>
        )}
        </div>
      </motion.div>
    </div>
  );
}
