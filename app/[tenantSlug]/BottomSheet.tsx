'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, useMotionValue, useTransform, animate, PanInfo } from 'framer-motion';
import Image from 'next/image';
import { MapPin, Lock } from 'lucide-react';
import { FilterChips } from './FilterChips';
import type { Tenant, LocationWithImages } from '@/types/database';

type SheetState = 'peek' | 'half' | 'full';

type Props = {
  tenant: Tenant;
  locations: LocationWithImages[];
  activeLocationId: string | null;
  locationTypes: string[];
  activeType: string | null;
  onTypeFilter: (type: string | null) => void;
  onCardFocus: (id: string) => void;
  onLocationOpen: (id: string) => void;
  onSheetStateChange?: (state: 'peek' | 'half' | 'full') => void;
  isLocked?: (id: string) => boolean;
  onLockedTap?: () => void;
};

const PRICE = ['', '€', '€€', '€€€', '€€€€'];

const TYPE_LABELS: Record<string, string> = {
  restaurant: 'Restaurant',
  beach: 'Beach',
  bar: 'Bar',
  viewpoint: 'Viewpoint',
  activity: 'Activity',
  shop: 'Shop',
  cafe: 'Café',
  hotel: 'Hotel',
};

export function BottomSheet({
  tenant,
  locations,
  activeLocationId,
  locationTypes,
  activeType,
  onTypeFilter,
  onCardFocus,
  onLocationOpen,
  onSheetStateChange,
  isLocked,
  onLockedTap,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerHeight, setContainerHeight] = useState(0);
  const [sheetState, setSheetState] = useState<SheetState>('half');
  const y = useMotionValue(0);

  // snap positions (y offset from top of sheet container)
  // larger y = sheet is lower = less visible
  const snapY = {
    full: 0,
    half: 0,
    peek: 0,
  };

  useEffect(() => {
    const h = window.innerHeight;
    setContainerHeight(h);
    snapY.full = h * 0.05;
    snapY.half = h * 0.48;
    snapY.peek = h * 0.92;
    // Venue list opens at half over the map
    y.set(snapY.half);
    onSheetStateChange?.('half');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (containerHeight === 0) return;
    const h = containerHeight;
    snapY.full = h * 0.05;
    snapY.half = h * 0.48;
    snapY.peek = h * 0.92;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerHeight]);

  // Scroll to active card when highlighted from map
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!activeLocationId) return;
    const card = listRef.current?.querySelector(`[data-location-id="${activeLocationId}"]`);
    if (card) {
      // Snap sheet to half if it's at peek
      if (sheetState === 'peek') {
        const h = window.innerHeight;
        snapTo('half', h);
      }
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocationId]);

  function getSnapY(state: SheetState) {
    const h = typeof window !== 'undefined' ? window.innerHeight : 700;
    if (state === 'full') return h * 0.05;
    if (state === 'half') return h * 0.48;
    return h * 0.92;
  }

  function snapTo(state: SheetState, _h?: number) {
    setSheetState(state);
    onSheetStateChange?.(state);
    animate(y, getSnapY(state), { type: 'spring', stiffness: 350, damping: 35 });
    if (state === 'full') {
      document.body.classList.add('sheet-full');
    } else {
      document.body.classList.remove('sheet-full');
    }
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const current = y.get();
    const h = window.innerHeight;
    const velocity = info.velocity.y;
    const snaps: [SheetState, number][] = [
      ['full', h * 0.05],
      ['half', h * 0.48],
      ['peek', h * 0.92],
    ];

    // Use velocity to bias snap direction
    let target: SheetState = 'peek';
    if (velocity < -300) {
      target = current < h * 0.3 ? 'full' : 'half';
    } else if (velocity > 300) {
      target = current > h * 0.65 ? 'peek' : 'half';
    } else {
      // Snap to nearest
      let minDist = Infinity;
      for (const [state, sy] of snaps) {
        const dist = Math.abs(current - sy);
        if (dist < minDist) {
          minDist = dist;
          target = state;
        }
      }
    }
    snapTo(target);
  }

  const scrim = useTransform(y, [getSnapY('full'), getSnapY('half')], [0.3, 0]);

  const isRoute = tenant.guide_type === 'route';
  const allList = locations;

  return (
    <>
      {/* Map scrim when full */}
      <motion.div
        className="absolute inset-0 bg-black pointer-events-none z-10"
        style={{ opacity: scrim }}
      />

      {/* Sheet */}
      <motion.div
        className="absolute left-0 right-0 bottom-0 z-20 flex flex-col bg-white rounded-t-3xl shadow-2xl"
        style={{ top: y }}
      >
        {/* Drag handle — only this area initiates drag */}
        <motion.div
          className="pt-3 pb-2 flex flex-col items-center cursor-grab active:cursor-grabbing touch-none"
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          onDrag={(_, info) => {
            const next = y.get() + info.delta.y;
            if (next >= 0) y.set(next);
          }}
          onDragEnd={onDragEnd}
          dragElastic={0}
        >
          <div className="w-10 h-1 rounded-full bg-stone-300" />
        </motion.div>

        {/* Filter chips — hidden for route guides, which are a fixed
            sequence of stops rather than a browsable-by-category list */}
        {!isRoute && (
          <div className="px-4 pb-3 shrink-0">
            <FilterChips
              types={locationTypes}
              active={activeType}
              onSelect={onTypeFilter}
            />
          </div>
        )}

        {/* Scrollable content — hidden at peek so only chips show */}
        {sheetState !== 'peek' && (
          <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain">
            <div className="px-4 pb-8">
              {allList.length === 0 ? (
                <p className="text-center text-stone-400 py-12 text-sm">No locations found.</p>
              ) : (
                <ul className="space-y-1">
                  {allList.map((loc, i) => (
                    <ListCard
                      key={loc.id}
                      loc={loc}
                      active={activeLocationId === loc.id}
                      locked={isLocked?.(loc.id) ?? false}
                      sequenceNumber={isRoute ? i + 1 : undefined}
                      onFocus={onCardFocus}
                      onOpen={(id) => { snapTo('half'); onLocationOpen(id); }}
                      onLockedTap={onLockedTap}
                    />
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </>
  );
}

function ListCard({
  loc,
  active,
  locked,
  sequenceNumber,
  onFocus,
  onOpen,
  onLockedTap,
}: {
  loc: LocationWithImages;
  active: boolean;
  locked: boolean;
  sequenceNumber?: number;
  onFocus: (id: string) => void;
  onOpen: (id: string) => void;
  onLockedTap?: () => void;
}) {
  const sortedImages = [...(loc.location_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const img = sortedImages[0];

  if (locked) {
    return (
      <li data-location-id={loc.id}>
        <button
          type="button"
          onClick={onLockedTap}
          className="w-full flex gap-3 p-3 -mx-1 rounded-xl transition-colors text-left hover:bg-stone-50"
        >
          {sequenceNumber !== undefined && (
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-stone-400 text-white text-xs font-semibold shrink-0 self-center tabular-nums">
              {sequenceNumber}
            </div>
          )}
          <div className="relative w-16 h-16 shrink-0 rounded-lg overflow-hidden bg-gradient-to-br from-stone-100 to-stone-200">
            {img && (
              <Image src={img.url} alt="" fill sizes="64px" className="object-cover blur-md grayscale opacity-60" />
            )}
            <div className="absolute inset-0 flex items-center justify-center">
              <Lock className="w-4 h-4 text-stone-500" />
            </div>
          </div>
          <div className="flex-1 min-w-0 self-center">
            <span className="text-xs text-amber-700 font-medium">
              {TYPE_LABELS[loc.type] ?? loc.type}
            </span>
            <h3 className="font-serif text-base leading-tight text-stone-400 truncate select-none">
              Locked spot
            </h3>
            <p className="text-xs text-stone-400 mt-0.5">Get the full guide to reveal</p>
          </div>
        </button>
      </li>
    );
  }

  return (
    <li data-location-id={loc.id}>
      <button
        type="button"
        onClick={() => onOpen(loc.id)}
        onMouseEnter={() => onFocus(loc.id)}
        className={`w-full flex gap-3 p-3 -mx-1 rounded-xl transition-colors text-left ${
          active ? 'bg-stone-100' : 'hover:bg-stone-50'
        }`}
      >
        {sequenceNumber !== undefined && (
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-stone-900 text-white text-xs font-semibold shrink-0 self-center tabular-nums">
            {sequenceNumber}
          </div>
        )}
        <div className="relative w-16 h-16 shrink-0 rounded-lg overflow-hidden bg-gradient-to-br from-stone-100 to-stone-200">
          {img && (
            <Image src={img.url} alt={img.alt || loc.name} fill sizes="64px" className="object-cover" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-xs text-amber-700 font-medium">
              {TYPE_LABELS[loc.type] ?? loc.type}
            </span>
            {loc.price_level && (
              <>
                <span className="text-stone-300">·</span>
                <span className="text-xs text-stone-400">{PRICE[loc.price_level]}</span>
              </>
            )}
          </div>
          <h3 className="font-serif text-base leading-tight text-stone-900 truncate">
            {loc.name}
          </h3>
          {loc.neighbourhood && (
            <div className="flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
              <p className="text-xs text-stone-400 truncate">{loc.neighbourhood}</p>
            </div>
          )}
        </div>
      </button>
    </li>
  );
}

