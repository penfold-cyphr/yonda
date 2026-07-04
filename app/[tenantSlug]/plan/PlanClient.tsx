'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mic, Sparkles, LocateFixed, X } from 'lucide-react';
import { motion, useMotionValue, animate, PanInfo } from 'framer-motion';
import Map, { Source, Layer, Marker, MapRef } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { ItineraryContent } from './ItineraryView';
import type { Tenant } from '@/types/database';

type ItineraryResult = {
  id?: string;
  shareSlug?: string;
  summary: string;
  travelMode: 'walking' | 'driving' | 'cycling';
  stops: ItineraryStop[];
  route: { geometry: GeoJSON.LineString; distanceMeters: number; durationSeconds: number } | null;
};

type ItineraryStop = {
  locationId: string;
  suggestedTime: string;
  durationMinutes: number;
  reasoning: string;
  travelToHere?: { distanceMeters: number; durationSeconds: number };
  location: {
    id: string; name: string; type: string;
    neighbourhood: string | null; short_description: string | null;
    address: string | null; lat: number; lng: number;
    primaryImage: string | null; imageAlt: string;
  };
};

type TenantMap = Pick<Tenant, 'id' | 'name' | 'slug' | 'default_lat' | 'default_lng' | 'default_zoom' | 'map_style'>;

type Props = {
  tenant: TenantMap;
  userId: string | null;
  initialPrompt?: string;
};

type SheetState = 'peek' | 'half' | 'full';

const SUGGESTIONS = [
  'A lazy morning with great coffee then a walk to the best viewpoint',
  'Spend the day on the best beach, then a traditional dinner nearby',
  'A scenic drive through the mountains with lunch at a local spot',
  'An evening out — cocktails, dinner, and somewhere to finish the night',
];

async function geocodeAddress(query: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${token}&limit=1`
    );
    const data = await res.json();
    const feature = data.features?.[0];
    if (!feature) return null;
    const [lng, lat] = feature.center as [number, number];
    return { lat, lng };
  } catch {
    return null;
  }
}

export function PlanClient({ tenant, userId, initialPrompt }: Props) {
  const mapRef = useRef<MapRef>(null);
  const [prompt, setPrompt] = useState(initialPrompt ?? '');
  const [date, setDate] = useState('');
  const [startText, setStartText] = useState('');
  const [startCoords, setStartCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ItineraryResult | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [activeStopIndex, setActiveStopIndex] = useState<number | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const sessionId = useRef(Math.random().toString(36).slice(2));

  // Sheet drag
  const y = useMotionValue(0);
  const [sheetState, setSheetState] = useState<SheetState>('half');

  function getSnapY(state: SheetState) {
    const h = typeof window !== 'undefined' ? window.innerHeight : 700;
    if (state === 'full') return h * 0.05;
    if (state === 'half') return h * 0.48;
    return h * 0.92;
  }

  function snapTo(state: SheetState) {
    setSheetState(state);
    animate(y, getSnapY(state), { type: 'spring', stiffness: 350, damping: 35 });
  }

  useEffect(() => {
    y.set(getSnapY('half'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onDragEnd(_: unknown, info: PanInfo) {
    const current = y.get();
    const h = typeof window !== 'undefined' ? window.innerHeight : 700;
    const velocity = info.velocity.y;
    const snaps: [SheetState, number][] = [
      ['full', h * 0.05],
      ['half', h * 0.48],
      ['peek', h * 0.92],
    ];
    let target: SheetState = 'half';
    if (velocity < -300) {
      target = current < h * 0.3 ? 'full' : 'half';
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

  // Fit map to itinerary bounds when result arrives
  useEffect(() => {
    if (!result || result.stops.length === 0 || !mapRef.current) return;
    const h = mapRef.current.getContainer().offsetHeight;
    const bounds = result.stops.reduce(
      (acc, s) => ([
        [Math.min(acc[0][0], s.location.lng), Math.min(acc[0][1], s.location.lat)],
        [Math.max(acc[1][0], s.location.lng), Math.max(acc[1][1], s.location.lat)],
      ] as [[number, number], [number, number]]),
      [[result.stops[0].location.lng, result.stops[0].location.lat],
       [result.stops[0].location.lng, result.stops[0].location.lat]] as [[number, number], [number, number]]
    );
    mapRef.current.fitBounds(bounds, {
      padding: { top: 60, bottom: Math.round(h * 0.55), left: 40, right: 40 },
      duration: 800,
    });
    snapTo('half');
    setActiveStopIndex(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  function handleStopFocus(index: number) {
    setActiveStopIndex(index);
    const stop = result?.stops[index];
    if (!stop || !mapRef.current) return;
    const h = mapRef.current.getContainer().offsetHeight;
    mapRef.current.flyTo({
      center: [stop.location.lng, stop.location.lat],
      zoom: 15, duration: 600,
      padding: { top: 60, bottom: Math.round(h * 0.55), left: 40, right: 40 },
    });
  }

  function clearStart() { setStartText(''); setStartCoords(null); }

  async function useGPS() {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStartCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStartText('Current location');
        setGpsLoading(false);
      },
      () => setGpsLoading(false),
      { timeout: 8000 }
    );
  }

  async function generate(overridePrompt?: string) {
    const p = overridePrompt ?? prompt;
    if (!p.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);

    let resolvedStart: { lat: number; lng: number } | undefined;
    if (startCoords) {
      resolvedStart = startCoords;
    } else if (startText.trim()) {
      const geocoded = await geocodeAddress(startText.trim());
      if (geocoded) resolvedStart = geocoded;
    }

    try {
      const res = await fetch('/api/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: tenant.id,
          prompt: p,
          date: date || undefined,
          startLocation: resolvedStart,
          userId: userId ?? undefined,
          sessionId: sessionId.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.detail ?? data.error ?? 'Something went wrong. Try again.');
      else setResult(data as ItineraryResult);
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  function startVoice() {
    const SR =
      (window as unknown as { SpeechRecognition?: typeof window.SpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: typeof window.SpeechRecognition }).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onresult = (e: SpeechRecognitionEvent) => {
      setPrompt(Array.from(e.results).map((r: SpeechRecognitionResult) => r[0].transcript).join(''));
    };
    rec.start();
    recognitionRef.current = rec;
  }

  const mapStyle = tenant.map_style ?? 'mapbox://styles/mapbox/streets-v12';

  return (
    <div className="relative w-full h-dvh overflow-hidden">
      {/* Full-screen map */}
      <Map
        ref={mapRef}
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
        mapStyle={mapStyle}
        initialViewState={{
          longitude: tenant.default_lng,
          latitude: tenant.default_lat,
          zoom: tenant.default_zoom,
        }}
        style={{ width: '100%', height: '100%' }}
      >
        {result?.route && (
          <Source id="route" type="geojson" data={result.route.geometry}>
            <Layer
              id="route-line"
              type="line"
              paint={{ 'line-color': '#1a1a1a', 'line-width': 3, 'line-opacity': 0.9 }}
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            />
          </Source>
        )}
        {result?.stops.map((stop, i) => (
          <Marker
            key={stop.locationId}
            longitude={stop.location.lng}
            latitude={stop.location.lat}
            anchor="bottom"
            onClick={(e) => { e.originalEvent.stopPropagation(); handleStopFocus(i); }}
          >
            <button
              className={`flex items-center justify-center w-8 h-8 rounded-full border-2 border-white text-sm font-medium transition-transform shadow-md ${
                activeStopIndex === i ? 'bg-amber-700 text-white scale-125' : 'bg-stone-900 text-white'
              }`}
            >
              {i + 1}
            </button>
          </Marker>
        ))}
      </Map>

      {/* Back button */}
      <Link
        href={`/${tenant.slug}`}
        className="absolute top-12 left-4 z-10 w-9 h-9 rounded-full bg-white/90 backdrop-blur shadow-md flex items-center justify-center"
      >
        <ArrowLeft className="w-4 h-4 text-stone-900" />
      </Link>

      {/* Draggable sheet */}
      <motion.div
        className="absolute left-0 right-0 bottom-0 z-20 flex flex-col bg-white rounded-t-3xl shadow-2xl"
        style={{ top: y }}
      >
        {/* Drag handle */}
        <motion.div
          className="pt-3 pb-2 flex flex-col items-center cursor-grab active:cursor-grabbing touch-none shrink-0"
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

        {/* Sheet header */}
        <div className="px-5 pb-4 shrink-0">
          <h1 className="font-serif text-xl font-semibold text-stone-900">Plan my day</h1>
          <p className="text-xs text-stone-500 mt-0.5">{tenant.name}</p>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-32">
          {result ? (
            <ItineraryContent
              tenantSlug={tenant.slug}
              itinerary={result}
              activeStopIndex={activeStopIndex}
              onStopFocus={handleStopFocus}
              onReset={() => { setResult(null); setActiveStopIndex(null); snapTo('half'); }}
            />
          ) : (
            <div className="flex flex-col gap-5">
              {/* Prompt */}
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-2">
                  What kind of day do you want?
                </label>
                <div className="relative">
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="A lazy morning with coffee and a viewpoint, then a long lunch by the sea…"
                    rows={3}
                    className="w-full px-4 py-3 pr-12 rounded-2xl border border-stone-300 text-sm text-stone-900 placeholder:text-stone-400 resize-none focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
                  />
                  <button
                    onMouseDown={startVoice}
                    onTouchStart={startVoice}
                    className={`absolute right-3 bottom-3 transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-stone-400 hover:text-stone-600'}`}
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-2">
                  Date <span className="text-stone-400 font-normal">(optional)</span>
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="px-4 py-3 rounded-2xl border border-stone-300 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
                />
              </div>

              {/* Start location */}
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-2">
                  Starting from <span className="text-stone-400 font-normal">(optional)</span>
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={startText}
                      onChange={(e) => { setStartText(e.target.value); if (startCoords) setStartCoords(null); }}
                      placeholder="Hotel, beach, address…"
                      className="w-full px-4 py-3 pr-9 rounded-2xl border border-stone-300 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white"
                    />
                    {startText && (
                      <button onClick={clearStart} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    onClick={useGPS}
                    disabled={gpsLoading}
                    title="Use my current location"
                    className={`shrink-0 w-12 h-12 rounded-2xl border flex items-center justify-center transition-colors ${
                      startCoords
                        ? 'bg-amber-700 border-amber-700 text-white'
                        : 'bg-white border-stone-300 text-stone-500 hover:border-stone-400 hover:text-stone-700'
                    }`}
                  >
                    {gpsLoading ? (
                      <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                    ) : (
                      <LocateFixed className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Suggestions */}
              {!prompt && (
                <div>
                  <p className="text-xs text-stone-400 uppercase tracking-wide font-semibold mb-2">Try one of these</p>
                  <div className="space-y-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => setPrompt(s)}
                        className="w-full text-left px-4 py-3 rounded-xl bg-white border border-stone-200 text-sm text-stone-700 hover:border-stone-400 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>}
            </div>
          )}
        </div>

      </motion.div>

      {/* CTA — outside the translated sheet, anchored to viewport bottom */}
      {!result && sheetState !== 'peek' && (
        <div className="absolute bottom-0 left-0 right-0 z-30 px-5 pb-10 pt-4 bg-gradient-to-t from-white via-white/95 to-transparent pointer-events-none">
          <button
            onClick={() => generate()}
            disabled={!prompt.trim() || loading}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-full bg-stone-900 text-white font-medium text-sm disabled:opacity-50 transition-opacity pointer-events-auto"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Planning your day…
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Plan my day
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
