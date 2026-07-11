'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import Map, { Source, Layer, Marker, MapRef, MapMouseEvent } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion, useMotionValue, animate, PanInfo } from 'framer-motion';
import { Search, ArrowLeft } from 'lucide-react';
import { GuideCard } from './GuideCard';
import { GUIDE_TYPE_INFO, getTypeInfo } from './GuideDetail';
import { TypeFilterBar } from './TypeFilterBar';
import { sqDist, type Camera } from '@/lib/geo';
import type { Tenant } from '@/types/database';

const NAV_HEIGHT = 56;
const NAV_MB = 32;
const NAV_H = NAV_HEIGHT + NAV_MB;

type SheetState = 'peek' | 'half' | 'full';

function getSnapY(state: SheetState) {
  const h = typeof window !== 'undefined' ? window.innerHeight : 700;
  if (state === 'full') return h * 0.08;
  if (state === 'half') return (h - NAV_H) * 0.5;
  // Nav bar is hidden at peek — the count bar hugs the screen bottom
  return h - 76;
}

function tenantsToGeoJSON(ts: Tenant[]) {
  return {
    type: 'FeatureCollection' as const,
    features: ts.map((t) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [t.default_lng, t.default_lat] as [number, number] },
      properties: { slug: t.slug, name: t.name },
    })),
  };
}

type Props = {
  tenants: Tenant[];
  activeType: string | null;
  onTypeChange: (type: string | null) => void;
  initialCamera: Camera | null;
  searchLabel: string | null;
  onClearSearch: () => void;
  onOpenSearch: () => void;
  onBackToCards: () => void;
  onOpenGuide: (tenant: Tenant) => void;
  onSheetStateChange?: (state: 'peek' | 'half' | 'full') => void;
  /** Bump `n` to command the sheet to a snap state (e.g. Nearby opens at half). */
  sheetRequest?: { state: 'peek' | 'half' | 'full'; n: number };
  /** The user's position — rendered as a blue dot (Nearby). */
  userLocation?: [number, number] | null;
};

// How many guides the sheet lists at a given zoom — fewer when zoomed out,
// so a world view shows highlights rather than an endless list.
function visibleLimit(zoom: number) {
  if (zoom < 4) return 5;
  if (zoom < 8) return 10;
  if (zoom < 11) return 20;
  return 50;
}

export function ResultsMap({
  tenants,
  activeType,
  onTypeChange,
  initialCamera,
  searchLabel,
  onClearSearch,
  onOpenSearch,
  onBackToCards,
  onOpenGuide,
  onSheetStateChange,
  sheetRequest,
  userLocation,
}: Props) {
  const mapRef = useRef<MapRef>(null);
  const activeSlugRef = useRef<string | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [unclusteredSlugs, setUnclusteredSlugs] = useState<Set<string>>(new Set());
  const [visible, setVisible] = useState<Tenant[]>([]);
  const [totalInArea, setTotalInArea] = useState(0);

  const filtered = useMemo(
    () => (activeType ? tenants.filter((t) => t.guide_type === activeType) : tenants),
    [tenants, activeType]
  );
  const geoJSON = useMemo(() => tenantsToGeoJSON(filtered), [filtered]);

  // Bottom sheet
  const [sheetState, setSheetState] = useState<SheetState>('peek');
  const y = useMotionValue(0);
  useEffect(() => {
    y.set(getSnapY('peek'));
    onSheetStateChange?.('peek');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function snapTo(state: SheetState) {
    setSheetState(state);
    onSheetStateChange?.(state);
    animate(y, getSnapY(state), { type: 'spring', stiffness: 350, damping: 35 });
  }

  // External sheet commands (e.g. the Nearby tab opens at half)
  useEffect(() => {
    if (sheetRequest) snapTo(sheetRequest.state);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetRequest?.n]);

  // Padding that centres a pin in the visible map area above the sheet
  function flyPadding(state: SheetState) {
    const h = window.innerHeight;
    const s = state === 'full' ? 'half' : state;
    return { top: 90, bottom: Math.round(h - getSnapY(s)), left: 40, right: 40 };
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const current = y.get();
    const h = window.innerHeight;
    const velocity = info.velocity.y;
    let target: SheetState = 'peek';
    if (velocity < -300) target = current < h * 0.35 ? 'full' : 'half';
    else if (velocity > 300) target = current > h * 0.65 ? 'peek' : 'half';
    else {
      let minDist = Infinity;
      for (const state of ['full', 'half', 'peek'] as SheetState[]) {
        const dist = Math.abs(current - getSnapY(state));
        if (dist < minDist) { minDist = dist; target = state; }
      }
    }
    snapTo(target);

    // Re-centre the active guide for the new sheet height — dragging the
    // sheet shut gives the pin the full map, opening it keeps it visible
    const activeTenant = filtered.find((t) => t.slug === activeSlugRef.current);
    if (activeTenant && mapRef.current) {
      mapRef.current.flyTo({
        center: [activeTenant.default_lng, activeTenant.default_lat],
        zoom: Math.max(mapRef.current.getZoom(), 11),
        duration: 450,
        padding: flyPadding(target),
      });
    }
  }

  // Viewport-driven list — recompute guides in bounds after every move
  const updateVisible = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    if (!b) return;
    const c = map.getCenter();
    const inBounds = filtered
      .filter((t) => b.contains([t.default_lng, t.default_lat]))
      .sort((a, x) => sqDist(a.default_lng, a.default_lat, c.lng, c.lat) - sqDist(x.default_lng, x.default_lat, c.lng, c.lat));
    setTotalInArea(inBounds.length);
    const limited = inBounds.slice(0, visibleLimit(map.getZoom()));
    setVisible((prev) => {
      if (prev.length === limited.length && prev.every((p, i) => p.slug === limited[i].slug)) return prev;
      return limited;
    });
  }, [filtered]);

  const updateUnclustered = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const features = map.querySourceFeatures('tenants-source', {
      filter: ['!', ['has', 'point_count']],
    });
    const slugs = new Set(features.map((f) => f.properties?.slug as string).filter(Boolean));
    setUnclusteredSlugs((prev) =>
      prev.size === slugs.size && [...slugs].every((s) => prev.has(s)) ? prev : slugs
    );
  }, []);

  // Re-run visibility when the type filter changes
  useEffect(() => { updateVisible(); }, [updateVisible]);

  const applyCamera = useCallback((camera: Camera | null) => {
    const map = mapRef.current;
    if (!map) return;
    if (!camera) {
      if (filtered.length === 0) return;
      if (filtered.length === 1) {
        map.flyTo({ center: [filtered[0].default_lng, filtered[0].default_lat], zoom: 10, duration: 0 });
      } else {
        const lngs = filtered.map((t) => t.default_lng);
        const lats = filtered.map((t) => t.default_lat);
        map.fitBounds(
          [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
          { padding: 80, maxZoom: 12, duration: 0 }
        );
      }
      return;
    }
    if ('bounds' in camera) {
      map.fitBounds(camera.bounds, { padding: 80, maxZoom: 13, duration: 0 });
    } else {
      map.flyTo({ center: camera.center, zoom: camera.zoom, duration: 0 });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered]);

  // Apply camera when a new search/destination arrives while mounted
  const lastCamera = useRef<Camera | null>(null);
  useEffect(() => {
    if (initialCamera && initialCamera !== lastCamera.current) {
      lastCamera.current = initialCamera;
      const map = mapRef.current;
      if (!map) return; // handled by onLoad
      if ('bounds' in initialCamera) {
        map.fitBounds(initialCamera.bounds, { padding: 80, maxZoom: 13, duration: 600 });
      } else {
        map.flyTo({ center: initialCamera.center, zoom: initialCamera.zoom, duration: 600 });
      }
    }
  }, [initialCamera]);

  // Cluster click — expand
  const handleMapClick = useCallback((e: MapMouseEvent) => {
    const feature = e.features?.[0];
    if (!feature?.properties?.cluster) return;
    const clusterId = feature.properties.cluster_id as number;
    const source = mapRef.current?.getSource('tenants-source') as unknown as {
      getClusterExpansionZoom: (id: number, cb: (err: Error | null, zoom: number) => void) => void;
    };
    if (!source) return;
    source.getClusterExpansionZoom(clusterId, (err, zoom) => {
      if (err || !mapRef.current) return;
      const coords = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
      mapRef.current.flyTo({ center: coords, zoom });
    });
  }, []);

  // Two-tap pins: first highlights + centres above the sheet, second opens
  const handlePinClick = useCallback((t: Tenant) => {
    if (activeSlugRef.current === t.slug) {
      onOpenGuide(t);
      return;
    }
    activeSlugRef.current = t.slug;
    setActiveSlug(t.slug);
    mapRef.current?.flyTo({
      center: [t.default_lng, t.default_lat],
      zoom: Math.max(mapRef.current.getZoom(), 11),
      duration: 500,
      padding: flyPadding(sheetState),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onOpenGuide, sheetState]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-100">
      {/* Header — back + search pill */}
      <div className="absolute top-4 left-4 right-4 z-10 flex gap-2">
        <button
          onClick={onBackToCards}
          className="w-11 h-11 rounded-full bg-white/95 backdrop-blur shadow-lg flex items-center justify-center shrink-0"
          aria-label="Back to cards"
        >
          <ArrowLeft className="w-4 h-4 text-stone-900" />
        </button>
        <button
          onClick={onOpenSearch}
          className="flex-1 flex items-center gap-2 bg-white/95 backdrop-blur rounded-full px-4 py-3 shadow-lg border border-white/50 text-left"
        >
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          {(() => {
            const typeLabel = activeType
              ? GUIDE_TYPE_INFO[activeType as keyof typeof GUIDE_TYPE_INFO]?.label.replace(' Guide', '')
              : null;
            const label =
              typeLabel && searchLabel
                ? `${typeLabel} in ${searchLabel}`
                : typeLabel
                  ? `${typeLabel} guides`
                  : searchLabel;
            return (
              <span className={`text-sm truncate ${label ? 'text-stone-900 font-medium' : 'text-stone-400'}`}>
                {label ?? 'Search city, landmark, or guide…'}
              </span>
            );
          })()}
        </button>
      </div>

      {/* Type filter — above the map, under the search bar */}
      <div className="absolute top-[4.75rem] left-0 right-0 z-10 px-4">
        <TypeFilterBar active={activeType} onChange={onTypeChange} />
      </div>

      {/* Map */}
      <Map
        ref={mapRef}
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        mapStyle="mapbox://styles/mapbox/streets-v12"
        initialViewState={{ longitude: 0, latitude: 20, zoom: 2 }}
        style={{ width: '100%', height: '100%' }}
        interactiveLayerIds={['clusters']}
        onClick={handleMapClick}
        onMoveStart={(e) => {
          // Only user-initiated pans/zooms clear state — programmatic flyTo
          // (search, camera) carries no originalEvent. Not in the public type.
          if (!(e as { originalEvent?: Event }).originalEvent) return;
          activeSlugRef.current = null;
          setActiveSlug(null);
          snapTo('peek');
          onClearSearch();
        }}
        onMoveEnd={updateVisible}
        onIdle={updateUnclustered}
        onLoad={() => {
          applyCamera(initialCamera);
          lastCamera.current = initialCamera;
          updateUnclustered();
          updateVisible();
        }}
      >
        <Source
          id="tenants-source"
          type="geojson"
          data={geoJSON}
          cluster={true}
          clusterMaxZoom={10}
          clusterRadius={50}
        >
          <Layer
            id="clusters"
            type="circle"
            filter={['has', 'point_count']}
            paint={{
              'circle-color': '#1c1917',
              'circle-radius': ['step', ['get', 'point_count'], 22, 5, 28, 10, 34],
              'circle-stroke-width': 2,
              'circle-stroke-color': '#ffffff',
            }}
          />
          <Layer
            id="cluster-count"
            type="symbol"
            filter={['has', 'point_count']}
            layout={{
              'text-field': '{point_count_abbreviated}',
              'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
              'text-size': 13,
            }}
            paint={{ 'text-color': '#ffffff' }}
          />
        </Source>

        {/* User location — blue dot */}
        {userLocation && (
          <Marker longitude={userLocation[0]} latitude={userLocation[1]} anchor="center">
            <div className="relative flex items-center justify-center">
              <div className="absolute w-6 h-6 rounded-full bg-blue-500/25 animate-ping" />
              <div className="w-3.5 h-3.5 rounded-full bg-blue-500 border-2 border-white shadow-md" />
            </div>
          </Marker>
        )}

        {/* Guide pins */}
        {filtered.map((t) => {
          if (!unclusteredSlugs.has(t.slug)) return null;
          const isActive = activeSlug === t.slug;
          const PinIcon = getTypeInfo(t.guide_type).icon;
          return (
            <Marker
              key={t.slug}
              longitude={t.default_lng}
              latitude={t.default_lat}
              anchor="bottom"
              onClick={(e) => e.originalEvent.stopPropagation()}
            >
              <button
                aria-label={t.name}
                onClick={() => handlePinClick(t)}
                className={`flex items-center gap-1.5 border-2 border-white transition-all duration-200 shadow-md rounded-full px-2.5 py-1 text-xs font-medium ${
                  isActive ? 'bg-amber-700 text-white scale-110' : 'bg-stone-900 text-white hover:scale-105'
                }`}
              >
                <PinIcon weight="bold" size={12} />
                <span className={`truncate ${isActive ? 'max-w-[10rem]' : 'max-w-[7.5rem]'}`}>{t.name}</span>
              </button>
            </Marker>
          );
        })}
      </Map>

      {/* Bottom sheet — viewport-driven list */}
      <motion.div
        className="absolute left-0 right-0 bottom-0 z-20 flex flex-col bg-white rounded-t-3xl shadow-2xl"
        style={{ top: y }}
      >
        <motion.div
          className="pt-3 pb-1 flex flex-col items-center cursor-grab active:cursor-grabbing touch-none"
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

        {/* Count header — always visible (the peek content) */}
        <button
          className="px-5 pb-3 text-center"
          onClick={() => snapTo(sheetState === 'peek' ? 'half' : 'peek')}
        >
          <span className="text-sm font-medium text-stone-900">
            {totalInArea > visible.length
              ? `Top ${visible.length} of ${totalInArea} guides in this area`
              : `${totalInArea} guide${totalInArea !== 1 ? 's' : ''} in this area`}
          </span>
        </button>

        {sheetState !== 'peek' && (
          <div className="flex-1 overflow-y-auto overscroll-contain px-3" style={{ paddingBottom: NAV_H + 24 }}>
            {visible.length === 0 ? (
              <div className="text-center py-10 px-4">
                <p className="text-sm text-stone-500 mb-3">No guides in this area yet.</p>
                {filtered.length > 0 && (
                  <button
                    onClick={() => applyCamera(null)}
                    className="text-sm font-medium text-stone-900 underline underline-offset-4"
                  >
                    Show all {filtered.length} guides
                  </button>
                )}
              </div>
            ) : (
              <ul className="space-y-1">
                {visible.map((t) => (
                  <li key={t.slug}>
                    <GuideCard
                      tenant={t}
                      active={activeSlug === t.slug}
                      onClick={() => {
                        // Second tap opens; first tap centres the pin in the
                        // map area above the sheet — same as venue cards
                        if (activeSlugRef.current === t.slug) {
                          onOpenGuide(t);
                          return;
                        }
                        activeSlugRef.current = t.slug;
                        setActiveSlug(t.slug);
                        if (sheetState === 'full') snapTo('half');
                        mapRef.current?.flyTo({
                          center: [t.default_lng, t.default_lat],
                          zoom: Math.max(mapRef.current.getZoom(), 11),
                          duration: 500,
                          padding: flyPadding(sheetState),
                        });
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
