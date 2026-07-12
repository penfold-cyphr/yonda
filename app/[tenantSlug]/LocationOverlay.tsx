'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, animate, PanInfo } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { X, Globe, Phone, Clock, MapPin, Headphones, Play, Pause, Lock, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { MiniMap } from './location/[id]/MiniMap';
import { getUnlockedLocations, unlockLocation, distanceMeters, UNLOCK_RADIUS_METERS } from '@/lib/unlocks';
import type { LocationWithImages, Review, Tenant } from '@/types/database';

type Props = {
  location: LocationWithImages | null;
  tenant: Tenant;
  onClose: () => void;
};

const TYPE_LABELS: Record<string, string> = {
  restaurant: 'Restaurant', beach: 'Beach', bar: 'Bar', viewpoint: 'Viewpoint',
  activity: 'Activity', shop: 'Shop', cafe: 'Café', hotel: 'Hotel',
};
const PRICE = ['', '€', '€€', '€€€', '€€€€'];
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS: Record<string, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed',
  thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};

export function LocationOverlay({ location, tenant, onClose }: Props) {
  const y = useMotionValue(typeof window !== 'undefined' ? window.innerHeight : 800);
  const [display, setDisplay] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [imgIndex, setImgIndex] = useState(0);

  const isRoute = tenant.guide_type === 'route';

  // Proximity-unlock — only relevant for route guides
  const [unlocked, setUnlocked] = useState(false);
  const [distance, setDistance] = useState<number | null>(null);
  const [geoDenied, setGeoDenied] = useState(false);

  useEffect(() => {
    if (!location) return;
    setUnlocked(getUnlockedLocations(tenant.slug).includes(location.id));
    setDistance(null);
    setGeoDenied(false);
  }, [location?.id, tenant.slug]);

  useEffect(() => {
    if (!isRoute || !location || unlocked || !navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setDistance(distanceMeters(pos.coords.latitude, pos.coords.longitude, location.lat, location.lng));
      },
      () => setGeoDenied(true),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [isRoute, location, unlocked]);

  function doUnlock() {
    if (!location) return;
    unlockLocation(tenant.slug, location.id);
    setUnlocked(true);
  }

  // Carousel
  const carouselX = useMotionValue(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!location) return;
    setDisplay(true);
    setImgIndex(0);
    carouselX.set(0);
    const h = window.innerHeight;
    y.set(h);
    animate(y, 0, { type: 'spring', stiffness: 400, damping: 40 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.id]);

  useEffect(() => {
    if (!location) { setReviews([]); return; }
    setReviews([]);
    const supabase = createClient();
    supabase
      .from('reviews')
      .select('*')
      .eq('location_id', location.id)
      .then(({ data }) => setReviews(data ?? []));
  }, [location?.id]);

  function close() {
    const h = window.innerHeight;
    animate(y, h, { type: 'spring', stiffness: 400, damping: 40 }).then(() => {
      setDisplay(false);
      onClose();
    });
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.velocity.y > 400 || info.offset.y > 150) {
      close();
    } else {
      animate(y, 0, { type: 'spring', stiffness: 400, damping: 40 });
    }
  }

  function onCarouselDragEnd(_: unknown, info: PanInfo) {
    const w = carouselRef.current?.offsetWidth ?? window.innerWidth;
    const { offset, velocity } = info;
    const sortedLen = location ? location.location_images.length : 0;

    let next = imgIndex;
    if (offset.x < -40 || velocity.x < -300) next = Math.min(imgIndex + 1, sortedLen - 1);
    else if (offset.x > 40 || velocity.x > 300) next = Math.max(imgIndex - 1, 0);

    setImgIndex(next);
    animate(carouselX, -next * w, { type: 'spring', stiffness: 400, damping: 40 });
  }

  if (!display) return null;

  const sortedImages = location
    ? [...location.location_images].sort((a, b) => a.sort_order - b.sort_order)
    : [];
  const openingHours = location?.opening_hours as Record<string, string> | null;

  return (
    <motion.div
      className="absolute inset-0 z-40 bg-stone-50 flex flex-col overflow-hidden"
      style={{ y }}
    >
      {/* Drag handle — floats over the image */}
      <motion.div
        className="absolute top-0 left-0 right-0 z-20 pt-3 pb-1 flex justify-center cursor-grab active:cursor-grabbing touch-none"
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        onDrag={(_, info) => {
          const next = y.get() + info.delta.y;
          if (next >= 0) y.set(next);
        }}
        onDragEnd={onDragEnd}
        dragElastic={0}
      >
        <div className="w-10 h-1 rounded-full bg-white/60" />
      </motion.div>

      {/* Close button — fixed above scroll */}
      <button
        onClick={close}
        className="absolute top-3 right-4 z-30 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Scrollable: image at the very top, then content */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-28">
        {/* Image carousel — swipeable strip, no arrows */}
        <div
          ref={carouselRef}
          className="relative h-72 bg-gradient-to-br from-stone-100 to-stone-200 overflow-hidden"
        >
          {sortedImages.length > 0 && (
            <>
              <motion.div
                className="flex h-full"
                style={{ x: carouselX, width: `${sortedImages.length * 100}%` }}
                drag={sortedImages.length > 1 ? 'x' : false}
                dragConstraints={{
                  left: -(sortedImages.length - 1) * (carouselRef.current?.offsetWidth ?? window.innerWidth),
                  right: 0,
                }}
                dragElastic={0.08}
                onDragEnd={onCarouselDragEnd}
              >
                {sortedImages.map((img, i) => (
                  <div
                    key={img.id}
                    className="relative h-full shrink-0"
                    style={{ width: `${100 / sortedImages.length}%` }}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt || location?.name || ''}
                      fill
                      sizes="100vw"
                      className="object-cover pointer-events-none"
                      priority={i === 0}
                    />
                  </div>
                ))}
              </motion.div>

              {sortedImages.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 pointer-events-none">
                  {sortedImages.map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === imgIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {location && (
          <div className="px-5 pt-5">
            {/* Header */}
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold uppercase tracking-widest text-amber-700">
                  {TYPE_LABELS[location.type] ?? location.type}
                </span>
                {location.price_level && (
                  <>
                    <span className="text-stone-300">·</span>
                    <span className="text-xs text-stone-500">{PRICE[location.price_level]}</span>
                  </>
                )}
                {location.neighbourhood && (
                  <>
                    <span className="text-stone-300">·</span>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-stone-400" />
                      <span className="text-xs text-stone-400">{location.neighbourhood}</span>
                    </div>
                  </>
                )}
              </div>
              <h1 className="font-serif text-3xl font-semibold text-stone-900">{location.name}</h1>
              {location.short_description && (
                <p className="mt-2 text-stone-600 italic text-base leading-relaxed">
                  {location.short_description}
                </p>
              )}
            </div>

            {/* Tags */}
            {location.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-5">
                {location.tags.map((tag) => (
                  <span key={tag} className="px-2.5 py-1 rounded-full text-xs bg-stone-100 text-stone-600">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Description */}
            {location.description && (
              <p className="text-stone-700 text-base leading-relaxed mb-6">{location.description}</p>
            )}

            {/* Audio guide */}
            {location.audio_url && (
              <AudioGuide key={location.id} url={location.audio_url} />
            )}

            {/* Contact */}
            <div className="space-y-3 mb-6">
              {location.address && (
                <div className="flex gap-3">
                  <MapPin className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <p className="text-sm text-stone-600">{location.address}</p>
                </div>
              )}
              {location.website && (
                <div className="flex gap-3">
                  <Globe className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <a
                    href={location.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-amber-700 underline underline-offset-2"
                  >
                    {location.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              {location.phone && (
                <div className="flex gap-3">
                  <Phone className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <a href={`tel:${location.phone}`} className="text-sm text-stone-600">{location.phone}</a>
                </div>
              )}
            </div>

            {/* Static map — tap to close overlay */}
            <div
              role="button"
              tabIndex={0}
              onClick={close}
              onKeyDown={(e) => e.key === 'Enter' && close()}
              className="mb-6 cursor-pointer"
              aria-label="Back to map"
            >
              <MiniMap lat={location.lat} lng={location.lng} name={location.name} />
            </div>

            {/* Opening hours — only shown when an admin has flagged them as relevant */}
            {location.show_hours && openingHours && (
              <div className="mb-6">
                <h2 className="font-semibold text-stone-900 mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-stone-400" />
                  Opening hours
                </h2>
                <div className="rounded-xl border border-stone-200 overflow-hidden">
                  {DAYS.map((day, i) => {
                    const hours = openingHours[day];
                    if (!hours) return null;
                    return (
                      <div
                        key={day}
                        className={`flex justify-between px-4 py-2.5 text-sm ${
                          i % 2 === 0 ? 'bg-white' : 'bg-stone-50'
                        }`}
                      >
                        <span className="font-medium text-stone-700">{DAY_LABELS[day]}</span>
                        <span className={hours === 'closed' ? 'text-stone-400 italic' : 'text-stone-600'}>
                          {hours === 'closed' ? 'Closed' : hours === 'open' ? 'Open' : hours}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Reviews */}
            {reviews.length > 0 && (
              <div>
                <h2 className="font-serif text-xl font-semibold text-stone-900 mb-3">Reviews</h2>
                <div className="space-y-3">
                  {reviews.map((review) => (
                    <div key={review.id} className="bg-white rounded-xl p-4 border border-stone-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-sm text-stone-800">{review.author}</span>
                        <span className="text-amber-500 text-sm">{'★'.repeat(review.rating)}</span>
                      </div>
                      <p className="text-sm text-stone-600 italic leading-relaxed">{review.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sticky CTA */}
      <div className="absolute bottom-0 left-0 right-0 px-5 pb-8 pt-4 bg-gradient-to-t from-stone-50 via-stone-50/95 to-transparent pointer-events-none">
        {location && (isRoute ? (
          unlocked ? (
            <div className="flex items-center justify-center gap-2 w-full py-3.5 rounded-full bg-emerald-50 text-emerald-700 font-medium text-sm pointer-events-auto">
              <Check className="w-4 h-4" />
              Unlocked
            </div>
          ) : (
            <button
              onClick={doUnlock}
              disabled={distance === null || distance > UNLOCK_RADIUS_METERS}
              className="flex flex-col items-center justify-center gap-0.5 w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm pointer-events-auto disabled:bg-stone-200 disabled:text-stone-400"
            >
              <span className="flex items-center gap-2">
                {(distance === null || distance > UNLOCK_RADIUS_METERS) && <Lock className="w-3.5 h-3.5" />}
                Unlock this stop
              </span>
              <span className="text-[11px] font-normal opacity-70">
                {geoDenied
                  ? 'Enable location to unlock'
                  : distance === null
                    ? 'Finding your location…'
                    : distance > UNLOCK_RADIUS_METERS
                      ? `Get within ${UNLOCK_RADIUS_METERS}m — ${Math.round(distance)}m away`
                      : 'You\'re close enough — tap to unlock'}
              </span>
            </button>
          )
        ) : (
          <Link
            href={`/${tenant.slug}/plan?prompt=${encodeURIComponent(`I want to visit ${location.name}`)}`}
            className="flex items-center justify-center w-full py-3.5 rounded-full bg-stone-900 text-white font-medium text-sm pointer-events-auto"
          >
            Build a day around this
          </Link>
        ))}
      </div>
    </motion.div>
  );
}

function AudioGuide({ url }: { url: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    return () => { audioRef.current?.pause(); };
  }, []);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play();
      setPlaying(true);
    }
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    audio.currentTime = ((e.clientX - rect.left) / rect.width) * duration;
  }

  function fmt(s: number) {
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  }

  const pct = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-100 p-4">
      <audio
        ref={audioRef}
        src={url}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onEnded={() => { setPlaying(false); setCurrentTime(0); }}
      />
      <div className="flex items-center gap-3">
        {/* Play / Pause */}
        <button
          onClick={toggle}
          className="w-11 h-11 rounded-full bg-amber-700 text-white flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition-transform"
        >
          {playing
            ? <Pause className="w-4 h-4" />
            : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        {/* Label + scrubber */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-2">
            <Headphones className="w-3.5 h-3.5 text-amber-700" />
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-widest">
              Audio guide
            </span>
          </div>
          {/* Progress bar */}
          <div
            role="slider"
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={currentTime}
            className="h-1.5 bg-amber-200 rounded-full cursor-pointer relative"
            onClick={seek}
          >
            <div
              className="absolute inset-y-0 left-0 bg-amber-700 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
          {/* Times */}
          <div className="flex justify-between mt-1.5">
            <span className="text-xs text-amber-600 tabular-nums">{fmt(currentTime)}</span>
            <span className="text-xs text-amber-600 tabular-nums">{duration ? fmt(duration) : '--:--'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
