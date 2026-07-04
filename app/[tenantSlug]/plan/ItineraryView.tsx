'use client';

import Link from 'next/link';
import Image from 'next/image';

export type Stop = {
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

export type Itinerary = {
  id?: string;
  shareSlug?: string;
  summary: string;
  travelMode: 'walking' | 'driving' | 'cycling';
  stops: Stop[];
  route: { geometry: GeoJSON.LineString; distanceMeters: number; durationSeconds: number } | null;
};

type Props = {
  tenantSlug: string;
  itinerary: Itinerary;
  activeStopIndex: number | null;
  onStopFocus: (index: number) => void;
  onReset: () => void;
};

function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)}m` : `${(meters / 1000).toFixed(1)}km`;
}

const TRAVEL_ICON: Record<string, string> = { walking: '🚶', driving: '🚗', cycling: '🚴' };

export function ItineraryContent({ tenantSlug, itinerary, activeStopIndex, onStopFocus, onReset }: Props) {
  return (
    <div className="flex flex-col gap-0">
      {/* Summary row */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-stone-500 mb-1">
            <span>{TRAVEL_ICON[itinerary.travelMode]}</span>
            {itinerary.route && (
              <>
                <span className="font-medium text-stone-700">{formatDuration(itinerary.route.durationSeconds)}</span>
                <span className="text-stone-300">·</span>
                <span>{formatDistance(itinerary.route.distanceMeters)}</span>
                <span className="text-stone-300">·</span>
              </>
            )}
            <span>{itinerary.stops.length} stops</span>
          </div>
          <p className="text-stone-700 text-sm leading-relaxed font-serif italic">{itinerary.summary}</p>
        </div>
        <button
          onClick={onReset}
          className="shrink-0 text-xs text-stone-400 hover:text-stone-600 underline underline-offset-2 mt-0.5"
        >
          Start over
        </button>
      </div>

      {/* Stop list */}
      <ol className="space-y-0">
        {itinerary.stops.map((stop, i) => (
          <li key={stop.locationId}>
            {i > 0 && stop.travelToHere && (
              <div className="flex items-center gap-2 py-2 pl-10 text-xs text-stone-400">
                <span>{TRAVEL_ICON[itinerary.travelMode]}</span>
                <span>{formatDuration(stop.travelToHere.durationSeconds)} · {formatDistance(stop.travelToHere.distanceMeters)}</span>
              </div>
            )}
            <Link
              href={`/${tenantSlug}/location/${stop.location.id}?from=plan`}
              onMouseEnter={() => onStopFocus(i)}
              className={`group flex gap-3 py-3 -mx-2 px-2 rounded-xl transition-colors ${
                activeStopIndex === i ? 'bg-stone-100' : 'hover:bg-stone-50'
              }`}
            >
              <div className="flex flex-col items-center gap-1.5 shrink-0">
                <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-medium ${
                  activeStopIndex === i ? 'bg-amber-700 text-white' : 'bg-stone-900 text-white'
                }`}>
                  {i + 1}
                </div>
                {i < itinerary.stops.length - 1 && <div className="w-px flex-1 bg-stone-200 min-h-[1rem]" />}
              </div>
              <div className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-stone-200">
                {stop.location.primaryImage ? (
                  <Image src={stop.location.primaryImage} alt={stop.location.imageAlt} fill sizes="64px" className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">{stop.location.type}</div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-1.5 mb-0.5">
                  <span className="text-xs font-medium text-amber-700 tabular-nums">{stop.suggestedTime}</span>
                  <span className="text-stone-300 text-xs">·</span>
                  <span className="text-xs text-stone-400">{stop.durationMinutes} min</span>
                </div>
                <h3 className="font-serif text-base leading-tight text-stone-900 group-hover:underline decoration-amber-600 underline-offset-4 truncate">
                  {stop.location.name}
                </h3>
                {stop.location.neighbourhood && (
                  <p className="text-xs text-stone-400 mt-0.5 uppercase tracking-wide">
                    {stop.location.type} · {stop.location.neighbourhood}
                  </p>
                )}
                <p className="text-xs text-stone-500 mt-1 leading-snug italic line-clamp-2">{stop.reasoning}</p>
              </div>
            </Link>
          </li>
        ))}
      </ol>

      {/* Actions */}
      <div className="mt-5 flex flex-col gap-2">
        {itinerary.shareSlug && (
          <button
            onClick={() => navigator.share?.({
              title: 'My day plan',
              url: `${window.location.origin}/${tenantSlug}/itinerary/${itinerary.shareSlug}`,
            })}
            className="w-full py-3 rounded-full border border-stone-300 text-stone-900 font-medium text-sm"
          >
            Share itinerary
          </button>
        )}
      </div>
    </div>
  );
}
