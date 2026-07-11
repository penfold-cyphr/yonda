'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import {
  MagnifyingGlass, MapPin, Heart, ChatCircle, User as UserIcon, UserCircle,
  Sparkle, Plus, MapTrifold, NavigationArrow,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { getLocalGuides, addLocalGuide, mergeGuides } from '@/lib/guides';
import type { Camera } from '@/lib/geo';
import { GuideCard } from './GuideCard';
import { GuideOverlay } from './GuideOverlay';
import { Landing } from './Landing';
import { ResultsMap } from './ResultsMap';
import { SearchOverlay } from './SearchOverlay';
import { Onboarding, ONBOARDING_KEY } from './Onboarding';
import type { Tenant } from '@/types/database';

type Props = {
  tenants: Tenant[];
};

type Tab = 'explore' | 'guides' | 'trips' | 'messages' | 'profile';
type Trip = { id: string; name: string; guides: string[]; createdAt: string };

const NAV_HEIGHT = 56;
const NAV_MB = 32;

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
  const [mapSheetState, setMapSheetState] = useState<'peek' | 'half' | 'full'>('peek');
  const [sheetRequest, setSheetRequest] = useState<{ state: 'peek' | 'half' | 'full'; n: number }>({ state: 'peek', n: 0 });

  const mapVisible = (activeTab === 'explore' && view === 'map') || activeTab === 'guides';

  // In map mode the nav hides at peek and animates in when the sheet is open
  const navHidden = mapVisible && mapSheetState === 'peek';

  // Nearby — map centred on the user, guides sheet open at half
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locNotice, setLocNotice] = useState('');

  function showLocNotice(msg: string) {
    setLocNotice(msg);
    setTimeout(() => setLocNotice(''), 5000);
  }

  async function openNearby() {
    setActiveTab('guides');
    setSearchLabel('Nearby');
    setSheetRequest((s) => ({ state: 'half', n: s.n + 1 }));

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
  const [loginSent, setLoginSent] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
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
      {/* Explore (map mode) + Nearby share the map; Explore cards is the landing */}
      {mapVisible ? (
        <ResultsMap
          tenants={tenants}
          activeType={activeType}
          onTypeChange={setActiveType}
          initialCamera={camera}
          searchLabel={searchLabel}
          onClearSearch={() => setSearchLabel(null)}
          onOpenSearch={() => setSearchOpen(true)}
          onBackToCards={() => { setActiveTab('explore'); setView('cards'); }}
          onOpenGuide={openGuide}
          onSheetStateChange={setMapSheetState}
          sheetRequest={sheetRequest}
          userLocation={userLocation}
        />
      ) : activeTab === 'explore' ? (
        <Landing
          tenants={tenants}
          activeType={activeType}
          onTypeChange={setActiveType}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenGuide={openGuide}
          onExploreDestination={exploreDestination}
        />
      ) : null}

      {/* Cards → Map floating toggle (landing only) */}
      {activeTab === 'explore' && view === 'cards' && (
        <button
          onClick={() => { setCamera(null); setSearchLabel(null); setView('map'); }}
          className="absolute left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium shadow-xl"
          style={{ bottom: NAV_MB + NAV_HEIGHT + 12 }}
        >
          Map
          <MapTrifold weight="bold" size={15} />
        </button>
      )}

      {/* Other tabs — full-screen panels */}
      {activeTab !== 'explore' && activeTab !== 'guides' && (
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
                  sent={loginSent} loading={loginLoading} error={loginError}
                  onSubmit={sendMagicLink}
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
          { id: 'guides',   label: 'Nearby',   Icon: NavigationArrow },
          { id: 'trips',    label: 'Trips',    Icon: Heart },
          { id: 'messages', label: 'Messages', Icon: ChatCircle },
          { id: 'profile',  label: 'Profile',  Icon: UserIcon },
        ] as { id: Tab; label: string; Icon: Icon }[]).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          const badge = id === 'trips' && trips.length > 0 ? trips.length : null;
          return (
            <button
              key={id}
              onClick={() => (id === 'guides' ? openNearby() : setActiveTab(id))}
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
    <div className="py-4">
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
          className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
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
