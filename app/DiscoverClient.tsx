'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Map, { Source, Layer, Marker, MapRef, MapMouseEvent } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion, useMotionValue, animate, PanInfo } from 'framer-motion';
import Image from 'next/image';
import { Search, ArrowRight } from 'lucide-react';
import {
  Compass, ForkKnife, Island, Martini, Mountains, Confetti, PaintBrush, Columns,
  MagnifyingGlass, MapPin, Heart, ChatCircle, User as UserIcon, UserCircle, NavigationArrow,
  Sparkle, Plus, MusicNotes,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { getLocalGuides, addLocalGuide, mergeGuides } from '@/lib/guides';
import { getMockReviews, avgRating, formatPrice } from '@/lib/reviews';
import { GuideOverlay } from './GuideOverlay';
import { Onboarding, ONBOARDING_KEY } from './Onboarding';
import type { Tenant } from '@/types/database';

type Props = {
  tenants: Tenant[];
};

type SheetState = 'peek' | 'half' | 'full';
type Tab = 'explore' | 'my-guides' | 'trips' | 'messages' | 'profile';
type Trip = { id: string; name: string; guides: string[]; createdAt: string };

const NAV_HEIGHT = 56;        // actual pill height
const NAV_MB     = 32;        // bottom gap (matches pb-8 = 2rem)
const NAV_H      = NAV_HEIGHT + NAV_MB; // total clearance for snap math

function getSnapY(state: SheetState) {
  const h = typeof window !== 'undefined' ? window.innerHeight : 700;
  if (state === 'full') return h * 0.05;
  if (state === 'half') return (h - NAV_H) * 0.45;
  return h - NAV_H - 20; // 20 px — just the drag handle visible
}

function tenantsToGeoJSON(ts: Tenant[]) {
  return {
    type: 'FeatureCollection' as const,
    features: ts.map((t) => ({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: [t.default_lng, t.default_lat] as [number, number],
      },
      properties: { slug: t.slug, name: t.name },
    })),
  };
}

/** Derive a pin icon from a tenant's slug / name / description. */
function guidePinIcon(tenant: Tenant): Icon {
  const text = `${tenant.slug} ${tenant.name} ${tenant.description ?? ''}`.toLowerCase();
  if (text.includes('graffiti') || text.includes('street art') || text.includes('mural') ||
      text.includes('paint'))
    return PaintBrush;
  if (text.includes('hip hop') || text.includes('hiphop') || text.includes('music') ||
      text.includes('dj'))
    return MusicNotes;
  if (text.includes('museum') || text.includes('gallery') || text.includes('collection') ||
      text.includes('exhibition'))
    return Columns;
  if (text.includes('food') || text.includes('foodie') || text.includes('eat') ||
      text.includes('restaurant') || text.includes('café') || text.includes('cafe') ||
      text.includes('speightstown'))
    return ForkKnife;
  if (text.includes('hik') || text.includes('trail') || text.includes('outdoor') ||
      text.includes('east-coast') || text.includes('nature') || text.includes('walking') ||
      text.includes('mountain'))
    return Mountains;
  if (text.includes('festival') || text.includes('cropover') || text.includes('carnival') ||
      text.includes('party'))
    return Confetti;
  if (text.includes('bar') || text.includes('drink') || text.includes('nightlife') ||
      text.includes('rum'))
    return Martini;
  if (text.includes('beach') || text.includes('coast') || text.includes('island'))
    return Island;
  return Compass;
}

export function DiscoverClient({ tenants }: Props) {
  const router = useRouter();
  const mapRef = useRef<MapRef>(null);
  const activeSlugRef = useRef<string | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [overlayTenant, setOverlayTenant] = useState<Tenant | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('explore');

  // Auth
  const [user, setUser] = useState<User | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginSent, setLoginSent] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // FTUX — splash + onboarding, shown once
  const [showOnboarding, setShowOnboarding] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(ONBOARDING_KEY)) setShowOnboarding(true);
    } catch {}
  }, []);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      const saved = (data.user?.user_metadata?.saved_guides as string[]) ?? [];
      setMyGuides(mergeGuides(saved, getLocalGuides()));
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      const saved = (session?.user?.user_metadata?.saved_guides as string[]) ?? [];
      setMyGuides(mergeGuides(saved, getLocalGuides()));
    });
    return () => subscription.unsubscribe();
  }, []);

  async function sendMagicLink() {
    setLoginLoading(true);
    setLoginError('');
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithOtp({
      email: loginEmail,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?redirect=/` },
    });
    if (err) setLoginError(err.message);
    else setLoginSent(true);
    setLoginLoading(false);
  }

  // My Guides — persisted in Supabase user metadata (used by owned-guide check)
  const [myGuides, setMyGuides] = useState<string[]>([]);

  async function addGuide(slug: string) {
    const next = myGuides.includes(slug) ? myGuides : [...myGuides, slug];
    setMyGuides(next);
    addLocalGuide(slug);
    if (user) {
      const supabase = createClient();
      await supabase.auth.updateUser({ data: { saved_guides: next } });
    }
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
  }

  // Trips — locally persisted named collections of guides
  const [trips, setTrips] = useState<Trip[]>([]);
  const [creatingTrip, setCreatingTrip] = useState(false);
  const [newTripName, setNewTripName] = useState('');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('yndr_trips');
      if (stored) setTrips(JSON.parse(stored));
    } catch {}
  }, []);

  function saveTrips(next: Trip[]) {
    setTrips(next);
    try { localStorage.setItem('yndr_trips', JSON.stringify(next)); } catch {}
  }

  function createTrip(name: string) {
    const trip: Trip = {
      id: crypto.randomUUID(),
      name: name.trim(),
      guides: [],
      createdAt: new Date().toISOString(),
    };
    saveTrips([trip, ...trips]);
    setCreatingTrip(false);
    setNewTripName('');
  }

  // Unclustered slugs — populated after first map idle; empty until then so
  // individual Markers never render on top of cluster circles.
  const [unclusteredSlugs, setUnclusteredSlugs] = useState<Set<string>>(new Set());

  // Bottom sheet
  const [sheetState, setSheetState] = useState<SheetState>('peek');
  const [containerHeight, setContainerHeight] = useState(0);
  const y = useMotionValue(0);

  useEffect(() => {
    const h = window.innerHeight;
    setContainerHeight(h);
    y.set(getSnapY('peek'));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function snapTo(state: SheetState) {
    setSheetState(state);
    animate(y, getSnapY(state), { type: 'spring', stiffness: 350, damping: 35 });
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const current = y.get();
    const h = containerHeight || window.innerHeight;
    const velocity = info.velocity.y;
    const snaps: [SheetState, number][] = [
      ['full', h * 0.05],
      ['half', h * 0.5],
      ['peek', h * 0.88],
    ];
    let target: SheetState = 'peek';
    if (velocity < -300) {
      target = current < h * 0.35 ? 'full' : 'half';
    } else if (velocity > 300) {
      target = current > h * 0.65 ? 'peek' : 'half';
    } else {
      let minDist = Infinity;
      for (const [state, sy] of snaps) {
        const dist = Math.abs(current - sy);
        if (dist < minDist) { minDist = dist; target = state; }
      }
    }
    snapTo(target);
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (t) => t.name.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q)
    );
  }, [tenants, searchQuery]);

  const myGuideTenants = useMemo(
    () => tenants.filter((t) => myGuides.includes(t.slug)),
    [tenants, myGuides]
  );
  const geoJSON = useMemo(() => tenantsToGeoJSON(filtered), [filtered]);

  // Padding that centres a pin in the visible map area above the sheet.
  // At peek the sheet is mostly hidden — use full screen height.
  function flyPadding() {
    const h = typeof window !== 'undefined' ? window.innerHeight : 700;
    if (sheetState === 'peek') return { top: 80, bottom: 80, left: 40, right: 40 };
    return { top: 80, bottom: Math.round(h - getSnapY(sheetState)), left: 40, right: 40 };
  }

  // Animation durations to match the location map — faster when more map is visible.
  // pinTap: matches MapView handlePinClick (600ms)
  // cardFocus: matches MapView handleCardFocus (400ms)
  function flyDuration(kind: 'pin' | 'card'): number {
    if (kind === 'pin') {
      // peek → most map visible, full → small strip; mirror MapView pin-tap (600ms base)
      if (sheetState === 'full') return 450;
      if (sheetState === 'half') return 500;
      return 600;
    }
    // card hover: snappier — mirrors MapView handleCardFocus (400ms)
    if (sheetState === 'full') return 300;
    if (sheetState === 'half') return 400;
    return 450;
  }

  // Sync unclustered slugs after each map idle
  const updateUnclustered = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const features = map.querySourceFeatures('tenants-source', {
      filter: ['!', ['has', 'point_count']],
    });
    const slugs = new Set(
      features.map((f) => f.properties?.slug as string).filter(Boolean)
    );
    setUnclusteredSlugs((prev) =>
      prev.size === slugs.size && [...slugs].every((s) => prev.has(s)) ? prev : slugs
    );
  }, []);

  // Fit bounds on load
  const handleMapLoad = useCallback(() => {
    if (!mapRef.current || filtered.length === 0) return;
    if (filtered.length === 1) {
      mapRef.current.flyTo({ center: [filtered[0].default_lng, filtered[0].default_lat], zoom: 10 });
      return;
    }
    const lngs = filtered.map((t) => t.default_lng);
    const lats = filtered.map((t) => t.default_lat);
    mapRef.current.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: 80, maxZoom: 12, duration: 0 }
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fit when search changes
  const didInitialFit = useRef(false);
  useEffect(() => {
    if (!didInitialFit.current) return;
    if (!mapRef.current || filtered.length === 0) return;
    if (filtered.length === 1) {
      mapRef.current.flyTo({ center: [filtered[0].default_lng, filtered[0].default_lat], zoom: 10 });
      return;
    }
    const lngs = filtered.map((t) => t.default_lng);
    const lats = filtered.map((t) => t.default_lat);
    mapRef.current.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: 80, maxZoom: 12 }
    );
  }, [filtered]);

  // Cluster click — expand
  const handleMapClick = useCallback((e: MapMouseEvent) => {
    const features = e.features;
    if (!features || features.length === 0) return;
    const feature = features[0];
    if (!feature.properties?.cluster) return;
    const clusterId = feature.properties.cluster_id as number;
    const source = mapRef.current?.getSource('tenants-source') as any;
    if (!source) return;
    source.getClusterExpansionZoom(clusterId, (err: Error | null, zoom: number) => {
      if (err || !mapRef.current) return;
      const coords = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
      mapRef.current.flyTo({ center: coords, zoom });
    });
  }, []);

  // Single tap on a list card — open guide/overlay immediately (map flies alongside)
  function handleListItemClick(t: Tenant) {
    activeSlugRef.current = t.slug;
    setActiveSlug(t.slug);
    mapRef.current?.flyTo({
      center: [t.default_lng, t.default_lat],
      zoom: 12,
      duration: flyDuration('card'),
      padding: flyPadding(),
    });
    if (myGuides.includes(t.slug)) {
      router.push('/' + t.slug);
    } else {
      setOverlayTenant(t);
    }
  }

  const handlePinClick = useCallback((slug: string, lng: number, lat: number) => {
    const t = tenants.find((x) => x.slug === slug);
    if (!t) return;

    if (activeSlugRef.current === slug) {
      // Second tap — open guide directly if owned, otherwise show overlay
      if (myGuides.includes(slug)) {
        router.push('/' + slug);
      } else {
        setOverlayTenant(t);
      }
      return;
    }

    // First tap — highlight + fly to
    activeSlugRef.current = slug;
    setActiveSlug(slug);
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 12, duration: flyDuration('pin'), padding: flyPadding() });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenants, sheetState, myGuides, router]);

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-stone-100">
      {/* Search bar */}
      <div className="absolute top-4 left-4 right-4 z-10">
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur rounded-2xl px-4 py-3 shadow-lg border border-white/50">
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search guides…"
            className="flex-1 bg-transparent text-sm text-stone-900 placeholder:text-stone-400 outline-none"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="text-stone-400 hover:text-stone-600 text-xs">
              Clear
            </button>
          )}
        </div>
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
        onDragStart={() => { activeSlugRef.current = null; setActiveSlug(null); snapTo('peek'); }}
        onIdle={updateUnclustered}
        onLoad={() => {
          didInitialFit.current = true;
          handleMapLoad();
          updateUnclustered();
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

        {/* Individual guide pins */}
        {filtered.map((t) => {
          if (!unclusteredSlugs.has(t.slug)) return null;
          const isActive = activeSlug === t.slug;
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
                onClick={() => handlePinClick(t.slug, t.default_lng, t.default_lat)}
                className={`flex items-center border-2 border-white text-white transition-all duration-200 shadow-md rounded-full ${
                  isActive
                    ? 'bg-amber-700 scale-110 gap-1.5 px-2.5 py-1 text-xs font-medium'
                    : 'bg-stone-900 hover:scale-105 w-7 h-7 justify-center'
                }`}
              >
                {(() => { const PinIcon = guidePinIcon(t); return <PinIcon weight="bold" size={13} />; })()}
                {isActive && (
                  <span className="max-w-[8rem] truncate">{t.name}</span>
                )}
              </button>
            </Marker>
          );
        })}
      </Map>

      {/* Bottom sheet — extends to screen bottom, nav bar floats above it */}
      <motion.div
        className="absolute left-0 right-0 bottom-0 z-20 flex flex-col bg-white rounded-t-3xl shadow-2xl"
        style={{ top: y }}
      >
        {/* Drag handle */}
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

        {/* Content — hidden at peek */}
        {sheetState !== 'peek' && (
          <div className="flex-1 overflow-y-auto overscroll-contain" style={{ paddingBottom: NAV_H + 24 }}>
            <div className="px-4">
              {/* Nearby — full guide list */}
              {activeTab === 'my-guides' && (
                <>
                  {filtered.length === 0 ? (
                    <p className="text-center text-stone-400 py-12 text-sm">No guides found.</p>
                  ) : (
                    <ul className="space-y-1">
                      {filtered.map((t) => (
                        <GuideListCard
                          key={t.slug}
                          tenant={t}
                          active={activeSlug === t.slug}
                          onClick={() => handleListItemClick(t)}
                        />
                      ))}
                    </ul>
                  )}
                </>
              )}

              {/* Trips — AI builder + named collections */}
              {activeTab === 'trips' && (
                <div className="pt-1">
                  {/* Build a trip with AI */}
                  <button
                    onClick={() => {
                      const target = myGuideTenants[0] ?? tenants[0];
                      if (target) router.push(`/${target.slug}/plan`);
                    }}
                    className="w-full flex items-center gap-3.5 p-4 mb-4 rounded-2xl bg-stone-900 text-white text-left active:scale-[0.98] transition-transform"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                      <Sparkle weight="fill" size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold leading-snug">Build a trip with AI</p>
                      <p className="text-xs text-white/55 mt-0.5">Tell us what you want — we'll plan it</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-white/50 shrink-0" />
                  </button>

                  {/* Purchased / saved guides */}
                  {myGuideTenants.length > 0 && (
                    <div className="mb-5">
                      <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">My guides</p>
                      <ul className="space-y-1">
                        {myGuideTenants.map((t) => (
                          <GuideListCard
                            key={t.slug}
                            tenant={t}
                            active={activeSlug === t.slug}
                            onClick={() => handleListItemClick(t)}
                          />
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Divider before collections */}
                  <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">Collections</p>

                  {/* Create trip inline form / button */}
                  {creatingTrip ? (
                    <div className="flex gap-2 mb-4">
                      <input
                        autoFocus
                        type="text"
                        value={newTripName}
                        onChange={(e) => setNewTripName(e.target.value)}
                        placeholder="Trip name…"
                        className="flex-1 px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newTripName.trim()) createTrip(newTripName);
                          if (e.key === 'Escape') { setCreatingTrip(false); setNewTripName(''); }
                        }}
                      />
                      <button
                        onClick={() => { if (newTripName.trim()) createTrip(newTripName); }}
                        disabled={!newTripName.trim()}
                        className="px-4 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-medium disabled:opacity-40"
                      >
                        Create
                      </button>
                      <button
                        onClick={() => { setCreatingTrip(false); setNewTripName(''); }}
                        className="px-3.5 py-2.5 rounded-xl border border-stone-200 text-stone-400 text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setCreatingTrip(true)}
                      className="w-full flex items-center justify-center gap-2 py-3 mb-4 rounded-xl border-2 border-dashed border-stone-200 text-stone-400 text-sm font-medium hover:border-stone-300 hover:text-stone-600 transition-colors"
                    >
                      <Plus weight="bold" size={15} />
                      Create a trip
                    </button>
                  )}

                  {/* Trip list */}
                  {trips.length === 0 ? (
                    <div className="text-center py-8">
                      <MapPin weight="light" size={36} className="text-stone-200 mx-auto mb-3" />
                      <p className="text-stone-400 text-sm">No trips yet.</p>
                      <p className="text-stone-400 text-xs mt-1">Create a trip to organise your guides.</p>
                    </div>
                  ) : (
                    <ul className="space-y-1">
                      {trips.map((trip) => (
                        <TripCard
                          key={trip.id}
                          trip={trip}
                          tenants={tenants}
                        />
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === 'messages' && (
                <div className="text-center py-12">
                  <ChatCircle weight="light" size={40} className="text-stone-300 mx-auto mb-3" />
                  <p className="font-serif text-lg font-semibold text-stone-900 mb-1">Messages</p>
                  <p className="text-stone-400 text-sm">Chat with guide authors and locals.</p>
                  <p className="text-xs text-stone-300 mt-8 uppercase tracking-widest">Coming soon</p>
                </div>
              )}

              {activeTab === 'profile' && (
                <>
                  {!user ? (
                    <LoginPrompt
                      email={loginEmail} onEmail={setLoginEmail}
                      sent={loginSent} loading={loginLoading} error={loginError}
                      onSubmit={sendMagicLink}
                      heading="Sign in"
                      sub="Access your guides, trips, and messages."
                    />
                  ) : (
                    <div className="py-6 space-y-4">
                      <div className="flex items-center gap-3 p-4 bg-stone-50 rounded-2xl">
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center shrink-0">
                          <span className="text-base font-semibold text-amber-800">
                            {user.email?.charAt(0).toUpperCase() ?? '?'}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-stone-900 truncate">{user.email}</p>
                          <p className="text-xs text-stone-400 mt-0.5">{myGuides.length} saved guide{myGuides.length !== 1 ? 's' : ''}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => router.push('/account')}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-stone-50 text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors"
                      >
                        Account settings
                        <ArrowRight className="w-4 h-4 text-stone-400" />
                      </button>
                      <button
                        onClick={signOut}
                        className="w-full py-3 rounded-full border border-stone-200 text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors"
                      >
                        Sign out
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </motion.div>

      {/* Floating bottom nav bar */}
      <div
        className="absolute left-5 right-5 z-30 flex items-center justify-around bg-white/95 backdrop-blur-md rounded-full px-1"
        style={{ bottom: NAV_MB, height: NAV_HEIGHT }}
      >
        {([
          { id: 'explore',   label: 'Explore',   Icon: MagnifyingGlass },
          { id: 'my-guides', label: 'Guides',    Icon: MapPin },
          { id: 'trips',     label: 'Trips',     Icon: Heart },
          { id: 'messages',  label: 'Messages',  Icon: ChatCircle },
          { id: 'profile',   label: 'Profile',   Icon: UserIcon },
        ] as { id: Tab; label: string; Icon: Icon }[]).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          const badge = id === 'trips' && trips.length > 0 ? trips.length : null;
          return (
            <button
              key={id}
              onClick={() => {
                setActiveTab(id);
                if (id === 'explore') {
                  snapTo('peek');
                } else if (sheetState === 'peek') {
                  snapTo('half');
                }
              }}
              className={`relative flex flex-col items-center gap-0.5 flex-1 py-1.5 transition-colors ${
                active ? 'text-stone-900' : 'text-stone-400'
              }`}
            >
              <Icon weight={active ? 'fill' : 'regular'} size={22} />
              <span className="text-[10px] font-medium leading-none">{label}</span>
              {badge && (
                <span className="absolute top-1 right-[18%] w-4 h-4 rounded-full bg-amber-600 text-white text-[9px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Guide overlay */}
      <GuideOverlay
        tenant={overlayTenant}
        allTenants={tenants}
        isOwned={overlayTenant ? myGuides.includes(overlayTenant.slug) : false}
        onClose={() => setOverlayTenant(null)}
        onViewGuide={(slug) => {
          const t = tenants.find((x) => x.slug === slug);
          if (t) setOverlayTenant(t);
        }}
        onGetGuide={async (slug) => {
          const t = tenants.find((x) => x.slug === slug);
          if (t && t.price_cents > 0) {
            // Paid guide — through checkout (account creation happens there)
            router.push('/checkout/' + slug);
          } else {
            await addGuide(slug);
            router.push('/' + slug);
          }
        }}
        onPreview={(slug) => {
          setOverlayTenant(null);
          router.push('/' + slug + '?preview=1');
        }}
      />

      {/* FTUX — splash + 3-step onboarding */}
      {showOnboarding && <Onboarding onDone={() => setShowOnboarding(false)} />}
    </div>
  );
}

function GuideListCard({
  tenant: t,
  active,
  onClick,
}: {
  tenant: Tenant;
  active: boolean;
  onClick: () => void;
}) {
  const reviews = getMockReviews(t.slug);
  const rating = avgRating(reviews);
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={`w-full flex gap-3 p-3 -mx-1 rounded-xl transition-colors text-left ${
          active ? 'bg-stone-100' : 'hover:bg-stone-50'
        }`}
      >
        <div className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-stone-100 to-stone-200">
          {t.hero_image && (
            <Image src={t.hero_image} alt={t.name} fill sizes="64px" className="object-cover" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-serif text-base font-semibold text-stone-900 truncate">{t.name}</p>
          <div className="flex items-center gap-1.5 mt-0.5 text-xs">
            {rating > 0 && (
              <>
                <span className="text-amber-500">★</span>
                <span className="font-medium text-stone-700">{rating.toFixed(1)}</span>
                <span className="text-stone-300">·</span>
              </>
            )}
            <span className="text-stone-500">
              {t.price_cents > 0 ? formatPrice(t.price_cents, t.currency) : 'Free'}
            </span>
            {t.author_name && (
              <>
                <span className="text-stone-300">·</span>
                <span className="text-stone-400 truncate">by {t.author_name}</span>
              </>
            )}
          </div>
          {t.description && (
            <p className="text-xs text-stone-500 mt-0.5 line-clamp-1">{t.description}</p>
          )}
        </div>
        <ArrowRight className="w-4 h-4 text-stone-400 shrink-0 self-center" />
      </button>
    </li>
  );
}

function TripCard({ trip, tenants }: { trip: Trip; tenants: Tenant[] }) {
  const guides = tenants.filter((t) => trip.guides.includes(t.slug));
  const preview = guides.slice(0, 3);
  const extra = guides.length - preview.length;
  return (
    <li>
      <button
        type="button"
        className="w-full flex gap-3 p-3 -mx-1 rounded-xl hover:bg-stone-50 transition-colors text-left"
      >
        {/* Thumbnail stack */}
        <div className="relative shrink-0 w-16 h-16">
          {preview.length === 0 ? (
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-stone-100 to-stone-200 flex items-center justify-center">
              <MapPin weight="light" size={22} className="text-stone-300" />
            </div>
          ) : (
            <div className="relative w-16 h-16">
              {preview.map((t, i) => (
                <div
                  key={t.slug}
                  className="absolute rounded-lg overflow-hidden border-2 border-white bg-gradient-to-br from-stone-100 to-stone-200"
                  style={{
                    width: 40, height: 40,
                    top: i * 8, left: i * 8,
                    zIndex: preview.length - i,
                  }}
                >
                  {t.hero_image && (
                    <Image src={t.hero_image} alt={t.name} fill sizes="40px" className="object-cover" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0 self-center">
          <p className="font-serif text-base font-semibold text-stone-900 truncate">{trip.name}</p>
          <p className="text-xs text-stone-400 mt-0.5">
            {guides.length === 0
              ? 'No guides yet'
              : `${guides.length} guide${guides.length !== 1 ? 's' : ''}${extra > 0 ? ` · +${extra} more` : ''}`}
          </p>
        </div>
        <ArrowRight className="w-4 h-4 text-stone-400 shrink-0 self-center" />
      </button>
    </li>
  );
}

function LoginPrompt({
  email, onEmail, sent, loading, error, onSubmit, heading, sub,
}: {
  email: string;
  onEmail: (v: string) => void;
  sent: boolean;
  loading: boolean;
  error: string;
  onSubmit: () => void;
  heading: string;
  sub: string;
}) {
  if (sent) {
    return (
      <div className="text-center py-10">
        <p className="text-3xl mb-3">✉️</p>
        <h2 className="font-serif text-lg font-semibold text-stone-900 mb-2">Check your email</h2>
        <p className="text-stone-500 text-sm">We sent a magic link to {email}.</p>
      </div>
    );
  }
  return (
    <div className="py-8">
      <div className="text-center mb-6">
        <UserCircle weight="light" size={36} className="text-stone-300 mx-auto mb-3" />
        <h2 className="font-serif text-lg font-semibold text-stone-900 mb-1">{heading}</h2>
        <p className="text-stone-500 text-sm">{sub}</p>
      </div>
      <div className="space-y-3">
        <input
          type="email"
          value={email}
          onChange={(e) => onEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
          onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button
          onClick={onSubmit}
          disabled={loading || !email}
          className="w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm disabled:opacity-50"
        >
          {loading ? 'Sending…' : 'Send magic link'}
        </button>
      </div>
    </div>
  );
}
