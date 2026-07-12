'use client';

import { useRef, useState, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react';
import Map, { Source, Layer, Marker, MapRef } from 'react-map-gl/mapbox';
import type { LngLatBounds } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Search, ArrowLeft } from 'lucide-react';
import { GUIDE_TYPE_INFO, getTypeInfo } from './GuideDetail';
import { sqDist, type Camera } from '@/lib/geo';
import { currentLightPreset, pitchForZoom } from '@/lib/mapStyle';
import { terminatorPolygon } from '@/lib/terminator';
import type { Tenant } from '@/types/database';

const FLY_PADDING = { top: 90, bottom: 110, left: 40, right: 40 };

// Map pins are capped at 30 (points + clusters combined) at any zoom level,
// however many guides are loaded — keeps rendering fast and the map legible
// with 100+ guides. Recomputed from the current viewport on every pan/zoom/
// search (all of which end in a `moveend`) and whenever the filter changes.
const MAX_PINS = 30;

type PinGroup =
  | { key: string; kind: 'point'; tenant: Tenant }
  | { key: string; kind: 'cluster'; lng: number; lat: number; tenants: Tenant[] };

function groupForBounds(tenants: Tenant[], bounds: LngLatBounds): PinGroup[] {
  const inBounds = tenants.filter((t) => bounds.contains([t.default_lng, t.default_lat]));
  if (inBounds.length <= MAX_PINS) {
    return inBounds.map((t) => ({ key: t.slug, kind: 'point', tenant: t }));
  }

  // Grid-cluster down to at most MAX_PINS cells, sized to the current
  // viewport's aspect ratio so cells are roughly square on screen.
  const west = bounds.getWest();
  const east = bounds.getEast();
  const south = bounds.getSouth();
  const north = bounds.getNorth();
  const lngSpan = Math.max(east - west, 1e-6);
  const latSpan = Math.max(north - south, 1e-6);
  const aspect = lngSpan / latSpan;
  const rows = Math.max(1, Math.round(Math.sqrt(MAX_PINS / aspect)));
  const cols = Math.max(1, Math.floor(MAX_PINS / rows));
  const cellLng = lngSpan / cols;
  const cellLat = latSpan / rows;

  const buckets: globalThis.Map<string, Tenant[]> = new globalThis.Map();
  for (const t of inBounds) {
    const col = Math.min(cols - 1, Math.floor((t.default_lng - west) / cellLng));
    const row = Math.min(rows - 1, Math.floor((t.default_lat - south) / cellLat));
    const key = `${col}_${row}`;
    const cell = buckets.get(key);
    if (cell) cell.push(t);
    else buckets.set(key, [t]);
  }

  return [...buckets.entries()].map(([key, members]) => {
    if (members.length === 1) return { key: members[0].slug, kind: 'point', tenant: members[0] };
    const lng = members.reduce((sum, t) => sum + t.default_lng, 0) / members.length;
    const lat = members.reduce((sum, t) => sum + t.default_lat, 0) / members.length;
    return { key, kind: 'cluster', lng, lat, tenants: members };
  });
}

type Props = {
  tenants: Tenant[];
  /** Slugs the signed-in user owns — powers the "Saved" filter tab. */
  myGuides: string[];
  activeType: string | null;
  initialCamera: Camera | null;
  searchLabel: string | null;
  onClearSearch: () => void;
  onOpenSearch: () => void;
  onOpenGuide: (tenant: Tenant) => void;
  /** The pin/card currently focused — shared with the list overlay. */
  focusedSlug: string | null;
  onFocusGuide: (tenant: Tenant) => void;
  /** Opens the shared overlay panel showing guides in the current viewport. */
  onOpenAreaList: () => void;
  /** Reports the viewport-driven guide list up for the shared overlay panel. */
  onAreaListChange: (guides: Tenant[], total: number) => void;
  /** Shows the back-to-explore button next to the search bar — true once
      the user has searched/navigated away from the default explore state. */
  showBack: boolean;
  onBack: () => void;
  /** The user's position — rendered as a blue dot (Nearby). */
  userLocation?: [number, number] | null;
};

export type ResultsMapHandle = {
  flyToTenant: (t: Tenant) => void;
  resetView: () => void;
};

// How many guides the area list surfaces at a given zoom — fewer when
// zoomed out, so a world view shows highlights rather than an endless list.
function visibleLimit(zoom: number) {
  if (zoom < 4) return 5;
  if (zoom < 8) return 10;
  if (zoom < 11) return 20;
  return 50;
}

export const ResultsMap = forwardRef<ResultsMapHandle, Props>(function ResultsMap({
  tenants,
  myGuides,
  activeType,
  initialCamera,
  searchLabel,
  onClearSearch,
  onOpenSearch,
  onOpenGuide,
  focusedSlug,
  onFocusGuide,
  onOpenAreaList,
  onAreaListChange,
  showBack,
  onBack,
  userLocation,
}, ref) {
  const mapRef = useRef<MapRef>(null);
  const [totalInArea, setTotalInArea] = useState(0);
  const [pinGroups, setPinGroups] = useState<PinGroup[]>([]);

  // Time-of-day lighting — Mapbox Standard has no "auto" preset, so we
  // compute it from local time and refresh it periodically.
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

  const filtered = useMemo(() => {
    if (activeType === 'saved') return tenants.filter((t) => myGuides.includes(t.slug));
    return activeType ? tenants.filter((t) => t.guide_type === activeType) : tenants;
  }, [tenants, activeType, myGuides]);

  // Viewport-driven — recomputes both the area list (for the shared overlay
  // panel) and the capped map pins after every pan/zoom/search settles.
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
    onAreaListChange(limited, inBounds.length);
    setPinGroups(groupForBounds(filtered, b));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered]);

  // Re-run visibility when the type filter changes
  useEffect(() => { updateVisible(); }, [updateVisible]);

  const applyCamera = useCallback((camera: Camera | null) => {
    const map = mapRef.current;
    if (!map) return;
    if (!camera) {
      if (filtered.length === 0) return;
      if (filtered.length === 1) {
        map.flyTo({ center: [filtered[0].default_lng, filtered[0].default_lat], zoom: 10, pitch: pitchForZoom(10), duration: 0 });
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
      map.flyTo({ center: camera.center, zoom: camera.zoom, pitch: pitchForZoom(camera.zoom), duration: 0 });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered]);

  // Apply camera when a new search/destination arrives while mounted
  const lastCamera = useRef<Camera | null>(null);
  useEffect(() => {
    if (initialCamera !== lastCamera.current) {
      lastCamera.current = initialCamera;
      const map = mapRef.current;
      if (!map) return; // handled by onLoad
      applyCamera(initialCamera);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCamera]);

  // Cluster tap — zoom to fit its members (or focus directly if just one)
  const handleClusterClick = useCallback((members: Tenant[]) => {
    if (members.length === 1) {
      onFocusGuide(members[0]);
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    const lngs = members.map((t) => t.default_lng);
    const lats = members.map((t) => t.default_lat);
    map.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: FLY_PADDING, maxZoom: Math.min(map.getZoom() + 3, 16), duration: 500 }
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onFocusGuide]);

  useImperativeHandle(ref, () => ({
    flyToTenant(t: Tenant) {
      const map = mapRef.current;
      if (!map) return;
      const targetZoom = Math.max(map.getZoom(), 11);
      map.flyTo({
        center: [t.default_lng, t.default_lat],
        zoom: targetZoom,
        pitch: pitchForZoom(targetZoom),
        duration: 500,
        padding: FLY_PADDING,
      });
    },
    resetView() {
      applyCamera(null);
    },
  }), [applyCamera]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-100">
      {/* Header — search pill (the map/list toggle and type filter are fixed
          above this, in the shared overlay panel rendered by DiscoverClient) */}
      <div className="absolute top-4 left-4 right-4 z-10 flex gap-2 pr-[60px]">
        {showBack && (
          <button
            onClick={onBack}
            aria-label="Back to explore"
            className="w-11 h-11 rounded-full bg-white/95 backdrop-blur shadow-lg border border-white/50 flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-stone-700" />
          </button>
        )}
        <button
          onClick={onOpenSearch}
          className="flex-1 flex items-center gap-2 bg-white/95 backdrop-blur rounded-full px-4 py-3 shadow-lg border border-white/50 text-left min-w-0"
        >
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          {(() => {
            const typeLabel = activeType && activeType !== 'saved'
              ? GUIDE_TYPE_INFO[activeType as keyof typeof GUIDE_TYPE_INFO]?.label.replace(' Guide', '')
              : activeType === 'saved' ? 'Saved' : null;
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

      {/* Map */}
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
        initialViewState={{ longitude: 0, latitude: 20, zoom: 2 }}
        style={{ width: '100%', height: '100%' }}
        onMoveStart={(e) => {
          // Only user-initiated pans/zooms clear state — programmatic flyTo
          // (search, camera) carries no originalEvent. Not in the public type.
          if (!(e as { originalEvent?: Event }).originalEvent) return;
          onClearSearch();
        }}
        onMoveEnd={updateVisible}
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
          applyCamera(initialCamera);
          lastCamera.current = initialCamera;
          mapRef.current?.setPitch(pitchForZoom(mapRef.current.getZoom()));
          updateVisible();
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

        {/* User location — blue dot */}
        {userLocation && (
          <Marker longitude={userLocation[0]} latitude={userLocation[1]} anchor="center">
            <div className="relative flex items-center justify-center">
              <div className="absolute w-6 h-6 rounded-full bg-blue-500/25 animate-ping" />
              <div className="w-3.5 h-3.5 rounded-full bg-blue-500 border-2 border-white shadow-md" />
            </div>
          </Marker>
        )}

        {/* Guide pins — capped at MAX_PINS (points + clusters) per viewport */}
        {pinGroups.map((g) => {
          if (g.kind === 'cluster') {
            return (
              <Marker
                key={g.key}
                longitude={g.lng}
                latitude={g.lat}
                anchor="center"
                onClick={(e) => e.originalEvent.stopPropagation()}
              >
                <button
                  aria-label={`${g.tenants.length} guides`}
                  onClick={() => handleClusterClick(g.tenants)}
                  className={`flex items-center justify-center rounded-full bg-stone-900 text-white border-2 border-white shadow-md text-xs font-bold hover:scale-105 transition-transform ${
                    g.tenants.length >= 10 ? 'w-11 h-11' : 'w-9 h-9'
                  }`}
                >
                  {g.tenants.length}
                </button>
              </Marker>
            );
          }
          const t = g.tenant;
          const isActive = focusedSlug === t.slug;
          const PinIcon = getTypeInfo(t.guide_type).icon;
          return (
            <Marker
              key={g.key}
              longitude={t.default_lng}
              latitude={t.default_lat}
              anchor="bottom"
              onClick={(e) => e.originalEvent.stopPropagation()}
            >
              <button
                aria-label={t.name}
                onClick={() => onFocusGuide(t)}
                className={`flex items-center border-2 border-white transition-all duration-200 shadow-md rounded-full ${
                  isActive
                    ? 'bg-amber-700 text-white scale-110 gap-1.5 px-2.5 py-1 text-xs font-medium'
                    : 'bg-stone-900 text-white hover:scale-105 w-7 h-7 justify-center'
                }`}
              >
                <PinIcon weight="bold" size={12} />
                {isActive && <span className="max-w-[10rem] truncate">{t.name}</span>}
              </button>
            </Marker>
          );
        })}
      </Map>

      {/* Guides-in-area pill — tap to open the shared overlay panel. Sized
          to match the type filter chips, sitting just above the panel's own
          peek strip (88px tall in DiscoverClient) so the two don't overlap. */}
      <button
        onClick={onOpenAreaList}
        className="absolute left-1/2 -translate-x-1/2 bottom-[100px] z-10 inline-flex items-center px-3.5 py-2 rounded-full text-xs font-medium bg-black/40 backdrop-blur-sm text-white shadow-lg whitespace-nowrap"
      >
        {totalInArea} guide{totalInArea !== 1 ? 's' : ''} in this area
      </button>
    </div>
  );
});
