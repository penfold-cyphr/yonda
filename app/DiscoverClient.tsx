'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useMotionValue, animate, type PanInfo } from 'framer-motion';
import { ArrowRight, Map as MapIcon, List } from 'lucide-react';
import {
  MagnifyingGlass, MapPin, Heart, ChatCircle, User as UserIcon, UserCircle,
  Sparkle, Plus,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { getLocalGuides, addLocalGuide, mergeGuides } from '@/lib/guides';
import type { Camera } from '@/lib/geo';
import { GuideCard } from './GuideCard';
import { GuideOverlay } from './GuideOverlay';
import { Landing } from './Landing';
import { ResultsMap, type ResultsMapHandle } from './ResultsMap';
import { SearchOverlay } from './SearchOverlay';
import { Onboarding, ONBOARDING_KEY } from './Onboarding';
import type { Tenant } from '@/types/database';

type Props = {
  tenants: Tenant[];
};

type Tab = 'explore' | 'trips' | 'messages' | 'profile';
type Trip = { id: string; name: string; guides: string[]; createdAt: string };

const NAV_HEIGHT = 56;
const NAV_MB = 32;
// Height of the panel's peek strip in map view — just tall enough to show
// the drag handle and the type filter, nothing else, so filters stay
// reachable without opening the full list. ResultsMap keeps its own
// "guides in this area" bar clear of this same height.
const PANEL_PEEK_HEIGHT = 88;

export function DiscoverClient({ tenants }: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('explore');

  // Explore state — cards ⇄ map, shared type filter, pending camera
  const [view, setView] = useState<'cards' | 'map'>('cards');
  const [activeType, setActiveType] = useState<string | null>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [searchLabel, setSearchLabel] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [overlayTenant, setOverlayTenant] = useState<Tenant | null>(null);

  // The explore list and the map's "guides in this area" list share one
  // overlay panel. `panelMode` picks which content it shows: 'explore' is
  // the curated browsing rails, 'area' is the map-viewport-driven list —
  // recomputed each time the panel opens, based on whether the user has
  // searched/navigated away (searchLabel set) since it last closed.
  const [panelMode, setPanelMode] = useState<'explore' | 'area'>('explore');
  const [areaGuides, setAreaGuides] = useState<Tenant[]>([]);
  // The pin/card currently focused — shared between the map and the panel
  // so tapping a card highlights + centres its pin, and vice versa.
  const [focusedSlug, setFocusedSlug] = useState<string | null>(null);
  const resultsMapRef = useRef<ResultsMapHandle>(null);

  // Explore: the map stays mounted underneath at all times; the guide list
  // (Landing) is a bottom-sheet overlay that slides up to 95% height over it
  // rather than a separate full-screen page. In map view it doesn't fully
  // hide — it rests as a peek strip at the bottom so the type filter stays
  // visible and tappable while browsing the map.
  const listY = useMotionValue(0);
  useEffect(() => {
    const h = window.innerHeight;
    listY.set(view === 'cards' ? h * 0.05 : h - PANEL_PEEK_HEIGHT);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const h = window.innerHeight;
    animate(listY, view === 'cards' ? h * 0.05 : h - PANEL_PEEK_HEIGHT, { type: 'spring', stiffness: 350, damping: 38 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  // Nav hides while purely browsing the map — it floats above the panel
  // again as soon as the list/area panel is fully open.
  const navHidden = activeTab === 'explore' && view === 'map';

  // Nearby — map centred on the user, guides sheet open at half
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locNotice, setLocNotice] = useState('');

  function showLocNotice(msg: string) {
    setLocNotice(msg);
    setTimeout(() => setLocNotice(''), 5000);
  }

  async function openNearby() {
    setActiveTab('explore');
    setView('map');
    setSearchLabel('Nearby');

    const fallbackToIp = async () => {
      // No GPS — approximate via IP so Nearby still lands somewhere real
      try {
        const res = await fetch('https://ipapi.co/json/');
        const data = await res.json();
        if (data.longitude && data.latitude) {
          const loc: [number, number] = [data.longitude, data.latitude];
          setUserLocation(loc);
          setCamera({ center: loc, zoom: 10 });
        }
      } catch {}
    };

    if (!navigator.geolocation) {
      fallbackToIp();
      return;
    }

    // If permission is already hard-denied the browser won't re-prompt —
    // tell the user instead of failing silently.
    try {
      const status = await navigator.permissions?.query({ name: 'geolocation' });
      if (status?.state === 'denied') {
        showLocNotice('Location is blocked in your browser settings — showing your approximate area.');
        fallbackToIp();
        return;
      }
    } catch {}

    // Triggers the browser permission prompt on first use
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        setUserLocation(loc);
        setCamera({ center: loc, zoom: 14 });
      },
      () => {
        showLocNotice('Couldn’t get your exact location — showing your approximate area.');
        fallbackToIp();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  // Init view/type from URL; keep URL in sync (shareable, back-friendly)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view');
    const t = params.get('type');
    if (v === 'map') setView('map');
    if (t) setActiveType(t);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (view === 'map') params.set('view', 'map');
    else params.delete('view');
    if (activeType) params.set('type', activeType);
    else params.delete('type');
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, [view, activeType]);

  // FTUX — splash + onboarding, shown once
  const [showOnboarding, setShowOnboarding] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(ONBOARDING_KEY)) setShowOnboarding(true);
    } catch {}
  }, []);

  // Auth
  const [user, setUser] = useState<User | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [loginSent, setLoginSent] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginVerifying, setLoginVerifying] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [myGuides, setMyGuides] = useState<string[]>([]);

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

  async function sendLoginCode() {
    setLoginLoading(true);
    setLoginError('');
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithOtp({ email: loginEmail });
    if (err) setLoginError(err.message);
    else setLoginSent(true);
    setLoginLoading(false);
  }

  async function verifyLoginCode() {
    setLoginVerifying(true);
    setLoginError('');
    const supabase = createClient();
    const { error: err } = await supabase.auth.verifyOtp({
      email: loginEmail,
      token: loginCode,
      type: 'email',
    });
    if (err) setLoginError(err.message);
    setLoginVerifying(false);
  }

  async function signInWithGoogle() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?redirect=/` },
    });
  }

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

  const myGuideTenants = useMemo(
    () => tenants.filter((t) => myGuides.includes(t.slug)),
    [tenants, myGuides]
  );

  // Opening a guide: owned → straight in; otherwise the overlay
  const openGuide = useCallback(
    (t: Tenant) => {
      if (myGuides.includes(t.slug)) {
        router.push('/' + t.slug);
      } else {
        setOverlayTenant(t);
      }
    },
    [myGuides, router]
  );

  function toggleExploreView() {
    if (view === 'cards') {
      setView('map');
    } else {
      openPanel();
    }
  }

  // Opening the panel (via toggle, drag, or tap): explore content by
  // default, unless the user has already searched/navigated away — then
  // show what's in this area.
  function openPanel() {
    setPanelMode(searchLabel ? 'area' : 'explore');
    setView('cards');
  }

  // Drag handle — snaps the panel open or back to its peek strip
  function onPanelDragEnd(_: unknown, info: PanInfo) {
    const h = window.innerHeight;
    const fullY = h * 0.05;
    const peekY = h - PANEL_PEEK_HEIGHT;
    const current = listY.get();
    const velocity = info.velocity.y;
    let target: 'cards' | 'map';
    if (velocity < -300) target = 'cards';
    else if (velocity > 300) target = 'map';
    else target = Math.abs(current - fullY) <= Math.abs(current - peekY) ? 'cards' : 'map';
    if (target === 'cards') openPanel();
    else setView('map');
  }

  // Tapping a pin or a list card: first tap focuses (highlights + centres
  // the pin), second tap opens the guide — shared by the map and the panel.
  const focusGuide = useCallback((t: Tenant) => {
    if (focusedSlug === t.slug) {
      openGuide(t);
      return;
    }
    setFocusedSlug(t.slug);
    resultsMapRef.current?.flyToTenant(t);
  }, [focusedSlug, openGuide]);

  function openAreaList() {
    setPanelMode('area');
    setView('cards');
  }

  function backToExplore() {
    setPanelMode('explore');
    setCamera(null);
    setSearchLabel(null);
    setFocusedSlug(null);
  }

  function showAllInArea() {
    resultsMapRef.current?.resetView();
  }

  function exploreDestination(ts: Tenant[], label: string) {
    const lngs = ts.map((t) => t.default_lng);
    const lats = ts.map((t) => t.default_lat);
    setCamera(
      ts.length === 1
        ? { center: [ts[0].default_lng, ts[0].default_lat], zoom: 11 }
        : { bounds: [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]] }
    );
    setSearchLabel(label);
    setView('map');
  }

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-stone-50">
      {/* Explore — the map stays mounted underneath; the guide list slides
          up over it as a 95%-height bottom sheet, driven by the same
          `view` state the round map/list toggle buttons flip. */}
      {activeTab === 'explore' && (
        <>
          <ResultsMap
            ref={resultsMapRef}
            tenants={tenants}
            myGuides={myGuides}
            activeType={activeType}
            initialCamera={camera}
            searchLabel={searchLabel}
            onClearSearch={() => { setSearchLabel(null); setFocusedSlug(null); }}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenGuide={openGuide}
            focusedSlug={focusedSlug}
            onFocusGuide={focusGuide}
            onOpenAreaList={openAreaList}
            onAreaListChange={(guides) => setAreaGuides(guides)}
            showBack={searchLabel !== null}
            onBack={backToExplore}
            userLocation={userLocation}
          />
          <motion.div
            className="absolute inset-x-0 bottom-0 z-20 rounded-t-3xl overflow-hidden shadow-2xl bg-stone-50 flex flex-col"
            style={{ top: listY }}
            onClick={() => { if (view === 'map') openPanel(); }}
          >
            {/* Drag handle — always visible, even at peek height; drag or
                tap to open the panel, drag down to collapse it again */}
            <motion.div
              className="pt-3 pb-2 flex justify-center cursor-grab active:cursor-grabbing touch-none shrink-0"
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              onDrag={(_, info) => {
                const h = window.innerHeight;
                const fullY = h * 0.05;
                const peekY = h - PANEL_PEEK_HEIGHT;
                const next = listY.get() + info.delta.y;
                listY.set(Math.min(Math.max(next, fullY), peekY));
              }}
              onDragEnd={onPanelDragEnd}
              dragElastic={0}
            >
              <div className="w-10 h-1 rounded-full bg-stone-300" />
            </motion.div>

            <Landing
              tenants={tenants}
              myGuides={user ? myGuideTenants : []}
              activeType={activeType}
              onTypeChange={setActiveType}
              onOpenGuide={openGuide}
              onExploreDestination={exploreDestination}
              mode={panelMode}
              expanded={view === 'cards'}
              areaGuides={areaGuides}
              focusedSlug={focusedSlug}
              onFocusGuide={focusGuide}
              onShowAllInArea={showAllInArea}
            />
          </motion.div>

          {/* Map/list toggle — fixed above both the map and the sliding list */}
          <button
            onClick={toggleExploreView}
            aria-label={view === 'cards' ? 'Switch to map view' : 'Switch to list view'}
            className="absolute top-4 right-4 z-30 w-[52px] h-[52px] rounded-full bg-black/40 backdrop-blur-sm text-white shadow-lg flex items-center justify-center shrink-0"
          >
            {view === 'cards' ? <MapIcon className="w-5 h-5" /> : <List className="w-5 h-5" />}
          </button>
        </>
      )}

      {/* Other tabs — full-screen panels */}
      {activeTab !== 'explore' && (
        <div
          className="absolute inset-0 overflow-y-auto overscroll-contain bg-stone-50 px-4 pt-5"
          style={{ paddingBottom: NAV_HEIGHT + NAV_MB + 24 }}
        >
          {activeTab === 'trips' && (
            <>
              <h1 className="font-serif text-2xl font-semibold text-stone-900 mb-4">Trips</h1>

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
                  <p className="text-xs text-white/55 mt-0.5">Tell us what you want — we&apos;ll plan it</p>
                </div>
                <ArrowRight className="w-4 h-4 text-white/50 shrink-0" />
              </button>

              {myGuideTenants.length > 0 && (
                <div className="mb-5">
                  <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">My guides</p>
                  <ul className="space-y-1 -mx-1">
                    {myGuideTenants.map((t) => (
                      <li key={t.slug}>
                        <GuideCard tenant={t} onClick={() => openGuide(t)} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">Collections</p>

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

              {trips.length === 0 ? (
                <div className="text-center py-8">
                  <MapPin weight="light" size={36} className="text-stone-200 mx-auto mb-3" />
                  <p className="text-stone-400 text-sm">No trips yet.</p>
                  <p className="text-stone-400 text-xs mt-1">Create a trip to organise your guides.</p>
                </div>
              ) : (
                <ul className="space-y-1">
                  {trips.map((trip) => (
                    <TripCard key={trip.id} trip={trip} tenants={tenants} />
                  ))}
                </ul>
              )}
            </>
          )}

          {activeTab === 'messages' && (
            <div className="text-center py-16">
              <ChatCircle weight="light" size={40} className="text-stone-300 mx-auto mb-3" />
              <p className="font-serif text-lg font-semibold text-stone-900 mb-1">Messages</p>
              <p className="text-stone-400 text-sm">Chat with guide authors and locals.</p>
              <p className="text-xs text-stone-300 mt-8 uppercase tracking-widest">Coming soon</p>
            </div>
          )}

          {activeTab === 'profile' && (
            <>
              <h1 className="font-serif text-2xl font-semibold text-stone-900 mb-4">Profile</h1>
              {!user ? (
                <LoginPrompt
                  email={loginEmail} onEmail={setLoginEmail}
                  code={loginCode} onCode={setLoginCode}
                  sent={loginSent} loading={loginLoading}
                  verifying={loginVerifying} error={loginError}
                  onSubmit={sendLoginCode}
                  onVerify={verifyLoginCode}
                  onChangeEmail={() => { setLoginSent(false); setLoginCode(''); setLoginError(''); }}
                  onGoogle={signInWithGoogle}
                  heading="Sign in"
                  sub="Access your guides, trips, and messages."
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-stone-100">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center shrink-0">
                      <span className="text-base font-semibold text-amber-800">
                        {user.email?.charAt(0).toUpperCase() ?? '?'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-stone-900 truncate">{user.email}</p>
                      <p className="text-xs text-stone-400 mt-0.5">
                        {myGuides.length} saved guide{myGuides.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => router.push('/account')}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white border border-stone-100 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Account settings
                    <ArrowRight className="w-4 h-4 text-stone-400" />
                  </button>
                  <button
                    onClick={signOut}
                    className="w-full py-3 rounded-full border border-stone-200 text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Floating bottom nav — hidden in map mode until the sheet opens */}
      <motion.div
        className="absolute left-5 right-5 z-30 flex items-center justify-around bg-white/95 backdrop-blur-md rounded-full px-1 shadow-lg"
        style={{ bottom: NAV_MB, height: NAV_HEIGHT }}
        initial={false}
        animate={navHidden ? { y: NAV_HEIGHT + NAV_MB + 16, opacity: 0 } : { y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 38 }}
      >
        {([
          { id: 'explore',  label: 'Explore',  Icon: MagnifyingGlass },
          { id: 'trips',    label: 'Trips',    Icon: Heart },
          { id: 'messages', label: 'Messages', Icon: ChatCircle },
          { id: 'profile',  label: 'Profile',  Icon: UserIcon },
        ] as { id: Tab; label: string; Icon: Icon }[]).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          const badge = id === 'trips' && trips.length > 0 ? trips.length : null;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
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
      </motion.div>

      {/* Location notice — shown when exact location is unavailable */}
      {locNotice && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 max-w-[90%]">
          <div className="bg-stone-900 text-white text-xs px-4 py-2.5 rounded-full shadow-lg text-center">
            {locNotice}
          </div>
        </div>
      )}

      {/* Search overlay */}
      {searchOpen && (
        <SearchOverlay
          tenants={tenants}
          onClose={() => setSearchOpen(false)}
          onSelectPlace={(cam, label) => {
            setSearchOpen(false);
            setCamera(cam);
            setSearchLabel(label);
            setActiveTab('explore');
            setView('map');
          }}
          onSelectGuide={(t) => {
            setSearchOpen(false);
            openGuide(t);
          }}
          onNearby={() => {
            setSearchOpen(false);
            openNearby();
          }}
        />
      )}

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

function TripCard({ trip, tenants }: { trip: Trip; tenants: Tenant[] }) {
  const guides = tenants.filter((t) => trip.guides.includes(t.slug));
  return (
    <li>
      <button
        type="button"
        className="w-full flex gap-3 p-3 -mx-1 rounded-xl hover:bg-white transition-colors text-left"
      >
        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-stone-100 to-stone-200 flex items-center justify-center shrink-0">
          <MapPin weight="light" size={22} className="text-stone-300" />
        </div>
        <div className="flex-1 min-w-0 self-center">
          <p className="font-serif text-base font-semibold text-stone-900 truncate">{trip.name}</p>
          <p className="text-xs text-stone-400 mt-0.5">
            {guides.length === 0 ? 'No guides yet' : `${guides.length} guide${guides.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <ArrowRight className="w-4 h-4 text-stone-400 shrink-0 self-center" />
      </button>
    </li>
  );
}

function LoginPrompt({
  email, onEmail, code, onCode, sent, loading, verifying, error,
  onSubmit, onVerify, onChangeEmail, onGoogle, heading, sub,
}: {
  email: string;
  onEmail: (v: string) => void;
  code: string;
  onCode: (v: string) => void;
  sent: boolean;
  loading: boolean;
  verifying: boolean;
  error: string;
  onSubmit: () => void;
  onVerify: () => void;
  onChangeEmail: () => void;
  onGoogle: () => void;
  heading: string;
  sub: string;
}) {
  if (sent) {
    return (
      <div className="py-4">
        <div className="text-center mb-6">
          <p className="text-3xl mb-3">✉️</p>
          <h2 className="font-serif text-lg font-semibold text-stone-900 mb-2">Enter your code</h2>
          <p className="text-stone-500 text-sm">We sent a 6-digit code to {email}.</p>
        </div>
        <div className="space-y-3">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => onCode(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            autoFocus
            className="w-full px-4 py-3 rounded-xl border border-stone-300 text-center text-lg tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
            onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && onVerify()}
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            onClick={onVerify}
            disabled={verifying || code.length !== 6}
            className="w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm disabled:opacity-50"
          >
            {verifying ? 'Verifying…' : 'Verify code'}
          </button>
          <button onClick={onChangeEmail} className="w-full text-center text-xs text-stone-400">
            Use a different email
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="py-4">
      <div className="text-center mb-6">
        <UserCircle weight="light" size={36} className="text-stone-300 mx-auto mb-3" />
        <h2 className="font-serif text-lg font-semibold text-stone-900 mb-1">{heading}</h2>
        <p className="text-stone-500 text-sm">{sub}</p>
      </div>

      <button
        onClick={onGoogle}
        className="w-full flex items-center justify-center gap-3 py-3 rounded-full border border-stone-300 text-stone-800 font-medium text-sm mb-4 hover:bg-stone-50 transition-colors"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
          <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"/>
          <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"/>
          <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
        </svg>
        Continue with Google
      </button>

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-stone-200" />
        <span className="text-xs text-stone-400">or</span>
        <div className="flex-1 h-px bg-stone-200" />
      </div>

      <div className="space-y-3">
        <input
          type="email"
          value={email}
          onChange={(e) => onEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
          onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button
          onClick={onSubmit}
          disabled={loading || !email}
          className="w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm disabled:opacity-50"
        >
          {loading ? 'Sending…' : 'Send code'}
        </button>
      </div>
    </div>
  );
}
