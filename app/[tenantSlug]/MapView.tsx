'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import Map, { Source, Layer, Marker, MapRef } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ForkKnife, Island, Martini, Binoculars, Lightning,
  ShoppingBag, Coffee, Bed, MapPin, LockSimple,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { ArrowLeft, X } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { SearchBar } from './SearchBar';
import { LocationOverlay } from './LocationOverlay';
import { addLocalGuide } from '@/lib/guides';
import { formatPrice } from '@/lib/reviews';
import { fetchWalkingRoute } from '@/lib/directions';
import { currentLightPreset, pitchForZoom } from '@/lib/mapStyle';
import { terminatorPolygon } from '@/lib/terminator';
import type { Tenant, LocationWithImages } from '@/types/database';

type Props = {
  tenant: Tenant;
  locations: LocationWithImages[];
  preview?: boolean;
};

// How many spots a preview unlocks (locations arrive featured-first)
const PREVIEW_UNLOCKED = 2;

const TYPE_ICONS: Record<string, Icon> = {
  restaurant: ForkKnife,
  beach: Island,
  bar: Martini,
  viewpoint: Binoculars,
  activity: Lightning,
  shop: ShoppingBag,
  cafe: Coffee,
  hotel: Bed,
};

export function MapView({ tenant, locations, preview = false }: Props) {
  const router = useRouter();
  const mapRef = useRef<MapRef>(null);
  const [showUnlock, setShowUnlock] = useState(false);

  const unlockedIds = useMemo(
    () => new Set(preview ? locations.slice(0, PREVIEW_UNLOCKED).map((l) => l.id) : locations.map((l) => l.id)),
    [preview, locations]
  );
  const isLocked = useCallback((id: string) => !unlockedIds.has(id), [unlockedIds]);

  function unlockGuide() {
    if (tenant.price_cents > 0) {
      router.push('/checkout/' + tenant.slug);
      return;
    }
    addLocalGuide(tenant.slug);
    router.replace('/' + tenant.slug);
  }
  const [activeLocationId, setActiveLocationId] = useState<string | null>(null);
  const activeLocationIdRef = useRef<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeType, setActiveType] = useState<string | null>(null);
  const [sheetState, setSheetState] = useState<'peek' | 'half' | 'full'>('half');
  const [openLocation, setOpenLocation] = useState<LocationWithImages | null>(null);
  const userMovedMap = useRef(false);

  // Time-of-day lighting — matches the Explore map: Mapbox Standard has no
  // "auto" preset, so we compute it from local time and refresh it
  // periodically, so both maps shift from day to night the same way.
  const [lightPreset, setLightPreset] = useState(currentLightPreset);
  useEffect(() => {
    const id = setInterval(() => {
      setLightPreset((prev) => {
        const next = currentLightPreset();
        return next === prev ? prev : next;
      });
    }, 15 * 60 * 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    mapRef.current?.getMap().setConfigProperty('basemap', 'lightPreset', lightPreset);
  }, [lightPreset]);

  // Day/night terminator — the actual sun-lit vs dark hemisphere, shown as
  // a soft overlay so the map reflects real daylight everywhere at once
  // (not just the viewer's own local time, which lightPreset uses).
  const [nightArea, setNightArea] = useState(() => terminatorPolygon());
  useEffect(() => {
    const id = setInterval(() => setNightArea(terminatorPolygon()), 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const isRoute = tenant.guide_type === 'route';

  const locationTypes = useMemo(
    () => Array.from(new Set(locations.map((l) => l.type))).sort(),
    [locations]
  );

  // Apply search + type filter — route guides skip type filtering entirely,
  // they're a fixed sequence of stops, not a browsable-by-category list.
  const filteredLocations = useMemo(() => {
    let result = locations;
    if (!isRoute && activeType) result = result.filter((l) => l.type === activeType);
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.short_description?.toLowerCase().includes(q) ||
          l.neighbourhood?.toLowerCase().includes(q) ||
          l.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return result;
  }, [locations, searchQuery, activeType, isRoute]);

  // Route path — road-following geometry from Mapbox Directions through
  // stops in their assigned sequence. Locations already arrive pre-ordered
  // by `sequence` from the server page.
  const [roadGeometry, setRoadGeometry] = useState<GeoJSON.LineString | null>(null);

  useEffect(() => {
    setRoadGeometry(null);
    if (!isRoute || locations.length < 2) return;
    let cancelled = false;
    fetchWalkingRoute(locations.map((l) => [l.lng, l.lat] as [number, number])).then((route) => {
      if (!cancelled && route) setRoadGeometry(route.geometry);
    });
    return () => { cancelled = true; };
  }, [isRoute, locations]);

  const routeLineGeoJSON = useMemo(() => {
    if (!isRoute || locations.length < 2) return null;
    // Straight-line fallback shown instantly while the real road geometry loads
    const geometry: GeoJSON.LineString = roadGeometry ?? {
      type: 'LineString',
      coordinates: locations.map((l) => [l.lng, l.lat] as [number, number]),
    };
    return { type: 'Feature' as const, geometry, properties: {} };
  }, [isRoute, locations, roadGeometry]);

  function sheetBottomPadding(h: number, state = sheetState) {
    if (state === 'peek') return Math.round(h * 0.12);
    if (state === 'full') return Math.round(h * 0.95);
    return Math.round(h * 0.52);
  }

  // Re-center the active location when sheet opens/closes (unless user moved the map)
  useEffect(() => {
    const locId = activeLocationIdRef.current;
    if (!locId || userMovedMap.current || !mapRef.current) return;
    const loc = locations.find((l) => l.id === locId);
    if (!loc) return;
    const h = mapRef.current.getContainer().offsetHeight;
    mapRef.current.flyTo({
      center: [loc.lng, loc.lat],
      zoom: 15,
      pitch: pitchForZoom(15),
      duration: 450,
      padding: { top: 80, bottom: sheetBottomPadding(h, sheetState), left: 0, right: 0 },
    });
  // Only fire when sheetState changes, not on every location change
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetState]);

  // Re-center in full map height when the location overlay is closed
  useEffect(() => {
    if (openLocation !== null) return;
    const locId = activeLocationIdRef.current;
    if (!locId || !mapRef.current) return;
    const loc = locations.find((l) => l.id === locId);
    if (!loc) return;
    const h = mapRef.current.getContainer().offsetHeight;
    mapRef.current.flyTo({
      center: [loc.lng, loc.lat],
      zoom: 15,
      pitch: pitchForZoom(15),
      duration: 500,
      padding: { top: 80, bottom: sheetBottomPadding(h, 'peek'), left: 0, right: 0 },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openLocation]);

  const handlePinClick = useCallback((locationId: string) => {
    if (isLocked(locationId)) {
      setShowUnlock(true);
      return;
    }
    userMovedMap.current = false;
    const loc = locations.find((l) => l.id === locationId);

    if (activeLocationIdRef.current === locationId) {
      // Second tap on the same pin — open the detail overlay
      if (loc) setOpenLocation(loc);
      return;
    }

    // First tap — highlight pin and center map
    activeLocationIdRef.current = locationId;
    setActiveLocationId(locationId);
    if (loc && mapRef.current) {
      const h = mapRef.current.getContainer().offsetHeight;
      mapRef.current.flyTo({
        center: [loc.lng, loc.lat],
        zoom: 15,
        pitch: pitchForZoom(15),
        duration: 600,
        padding: { top: 80, bottom: sheetBottomPadding(h), left: 0, right: 0 },
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations, sheetState]);

  const handleCardFocus = useCallback((locationId: string) => {
    userMovedMap.current = false;
    activeLocationIdRef.current = locationId;
    setActiveLocationId(locationId);
    const loc = locations.find((l) => l.id === locationId);
    if (loc && mapRef.current) {
      const h = mapRef.current.getContainer().offsetHeight;
      mapRef.current.flyTo({
        center: [loc.lng, loc.lat],
        zoom: 14,
        pitch: pitchForZoom(14),
        duration: 400,
        padding: { top: 80, bottom: sheetBottomPadding(h), left: 0, right: 0 },
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations, sheetState]);

  const handleLocationOpen = useCallback((locationId: string) => {
    if (isLocked(locationId)) {
      setShowUnlock(true);
      return;
    }
    const loc = locations.find((l) => l.id === locationId);
    if (loc) setOpenLocation(loc);
    activeLocationIdRef.current = locationId;
    setActiveLocationId(locationId);
  }, [locations, isLocked]);

  const handleTypeFilter = useCallback((type: string | null) => {
    setActiveType(type);
    setActiveLocationId(null);
    const targets = type ? locations.filter((l) => l.type === type) : locations;
    if (targets.length === 0 || !mapRef.current) return;
    const map = mapRef.current;
    const h = map.getContainer().offsetHeight;
    const pad = { top: 80, bottom: sheetBottomPadding(h), left: 40, right: 40 };
    if (targets.length === 1) {
      map.flyTo({ center: [targets[0].lng, targets[0].lat], zoom: 14, pitch: pitchForZoom(14), duration: 500, padding: pad });
    } else {
      const bounds = targets.reduce(
        (acc, l) => ([
          [Math.min(acc[0][0], l.lng), Math.min(acc[0][1], l.lat)],
          [Math.max(acc[1][0], l.lng), Math.max(acc[1][1], l.lat)],
        ] as [[number, number], [number, number]]),
        [[targets[0].lng, targets[0].lat], [targets[0].lng, targets[0].lat]] as [[number, number], [number, number]]
      );
      map.fitBounds(bounds, { padding: pad, duration: 600, maxZoom: 14 });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations, sheetState]);

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-stone-100">
      {/* Full-screen map */}
      <Map
        ref={mapRef}
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        mapStyle="mapbox://styles/mapbox/standard"
        config={{
          basemap: {
            theme: 'default',
            lightPreset,
            show3dObjects: true,
          },
        }}
        terrain={{ source: 'mapbox-dem', exaggeration: 1.4 }}
        initialViewState={{
          longitude: tenant.default_lng,
          latitude: tenant.default_lat,
          zoom: tenant.default_zoom,
        }}
        style={{ width: '100%', height: '100%' }}
        onDragStart={() => { userMovedMap.current = true; }}
        onZoom={(e) => {
          // Only user-driven zoom (wheel/pinch) auto-tilts live — programmatic
          // flyTo/fitBounds set their own target pitch (see calls below).
          // Calling setPitch mid-flyTo would otherwise cancel the animation.
          if (!(e as { originalEvent?: Event }).originalEvent) return;
          const map = mapRef.current;
          if (!map) return;
          map.setPitch(pitchForZoom(map.getZoom()));
        }}
        onLoad={() => {
          if (!mapRef.current || locations.length === 0) return;
          const h = mapRef.current.getContainer().offsetHeight;
          const pad = { top: 80, bottom: sheetBottomPadding(h, 'half'), left: 40, right: 40 };
          if (locations.length === 1) {
            mapRef.current.flyTo({ center: [locations[0].lng, locations[0].lat], zoom: 14, pitch: pitchForZoom(14), padding: pad, duration: 0 });
            return;
          }
          const lngs = locations.map((l) => l.lng);
          const lats = locations.map((l) => l.lat);
          mapRef.current.fitBounds(
            [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
            { padding: pad, maxZoom: 14, duration: 0 }
          );
          mapRef.current.setPitch(pitchForZoom(mapRef.current.getZoom()));
        }}
      >
        <Source
          id="mapbox-dem"
          type="raster-dem"
          url="mapbox://mapbox.terrain-rgb"
          tileSize={512}
          maxzoom={14}
        />

        {/* Day/night terminator — real sun-lit vs dark hemisphere */}
        <Source id="night-area" type="geojson" data={nightArea}>
          <Layer
            id="night-area-fill"
            type="fill"
            slot="middle"
            paint={{ 'fill-color': '#0a1128', 'fill-opacity': 0.35 }}
          />
        </Source>

        {/* Route path — connects stops in sequence order */}
        {routeLineGeoJSON && (
          <Source id="route-path" type="geojson" data={routeLineGeoJSON}>
            <Layer
              id="route-path-line"
              type="line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={
                roadGeometry
                  // Real road-following geometry — solid line
                  ? { 'line-color': '#78716c', 'line-width': 3 }
                  // Straight-line fallback while Directions loads — dashed
                  // signals "not yet the real path"
                  : { 'line-color': '#a8a29e', 'line-width': 3, 'line-dasharray': [0.2, 1.6] }
              }
            />
          </Source>
        )}

        {/* Location pins */}
        {filteredLocations.map((loc, i) => (
          <Marker
            key={loc.id}
            longitude={loc.lng}
            latitude={loc.lat}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              handlePinClick(loc.id);
            }}
          >
            <button
              aria-label={isLocked(loc.id) ? 'Locked spot' : loc.name}
              className={`flex items-center border-2 border-white transition-all duration-200 shadow-md rounded-full ${
                isLocked(loc.id)
                  ? 'bg-stone-400/90 text-white w-7 h-7 justify-center'
                  : activeLocationId === loc.id
                    ? 'bg-amber-700 text-white scale-110 gap-1.5 px-2.5 py-1 text-xs font-medium'
                    : 'bg-stone-900 text-white hover:scale-105 w-7 h-7 justify-center'
              }`}
            >
              {(() => {
                if (isLocked(loc.id)) return <LockSimple weight="bold" size={13} />;
                if (isRoute) return <span className="tabular-nums leading-none">{i + 1}</span>;
                const TypeIcon = TYPE_ICONS[loc.type] ?? MapPin;
                return <TypeIcon weight="bold" size={13} />;
              })()}
              {!isLocked(loc.id) && activeLocationId === loc.id && (
                <span className="max-w-24 truncate">{loc.name}</span>
              )}
            </button>
          </Marker>
        ))}
      </Map>

      {/* Floating search bar + back button */}
      <div className="absolute top-4 left-4 right-4 z-10 flex gap-2">
        <Link
          href="/"
          className="w-11 h-11 rounded-full bg-white/90 backdrop-blur shadow-md flex items-center justify-center shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-stone-900" />
        </Link>
        <div className="flex-1">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={`Search ${tenant.name}…`}
          />
        </div>
      </div>

      {/* Preview banner */}
      {preview && (
        <div className="absolute top-[4.5rem] left-4 right-4 z-10 flex justify-center">
          <button
            onClick={() => setShowUnlock(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-900/90 backdrop-blur text-white text-xs font-medium shadow-md"
          >
            <LockSimple weight="bold" size={11} />
            Preview · {Math.min(PREVIEW_UNLOCKED, locations.length)} of {locations.length} spots unlocked
          </button>
        </div>
      )}

      {/* Bottom sheet */}
      <BottomSheet
        tenant={tenant}
        locations={filteredLocations}
        activeLocationId={activeLocationId}
        locationTypes={locationTypes}
        activeType={activeType}
        onTypeFilter={handleTypeFilter}
        onCardFocus={handleCardFocus}
        onLocationOpen={handleLocationOpen}
        onSheetStateChange={setSheetState}
        isLocked={preview ? isLocked : undefined}
        onLockedTap={() => setShowUnlock(true)}
      />

      {/* Location overlay */}
      <LocationOverlay
        location={openLocation}
        tenant={tenant}
        onClose={() => { setOpenLocation(null); }}
      />

      {/* Unlock prompt */}
      {showUnlock && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/40" onClick={() => setShowUnlock(false)}>
          <div
            className="w-full bg-white rounded-t-3xl px-6 pt-6 pb-10 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowUnlock(false)}
              className="absolute right-4 mt-[-0.5rem] w-9 h-9 rounded-full bg-stone-100 flex items-center justify-center text-stone-500"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center mx-auto mb-4">
              <LockSimple weight="bold" size={22} className="text-amber-700" />
            </div>
            <h2 className="font-serif text-xl font-semibold text-stone-900 mb-1.5">
              Unlock all {locations.length} spots
            </h2>
            <p className="text-sm text-stone-500 mb-6 max-w-xs mx-auto">
              You&apos;re previewing {tenant.name}. Get the full guide to see every spot
              {tenant.author_name ? ` — paid directly to ${tenant.author_name}` : ''}.
            </p>
            <button
              onClick={unlockGuide}
              className="w-full py-3.5 rounded-full bg-stone-900 text-white font-medium text-sm"
            >
              {tenant.price_cents > 0
                ? `Get the full guide · ${formatPrice(tenant.price_cents, tenant.currency)}`
                : 'Get the full guide'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
