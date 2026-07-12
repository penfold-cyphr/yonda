import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Globe, Phone, Clock, MapPin } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { ImageCarousel } from './ImageCarousel';
import { FavouriteButton } from './FavouriteButton';
import { MiniMap } from './MiniMap';
import type { Location, LocationImage, Review } from '@/types/database';

type LocationFull = Location & {
  location_images: LocationImage[];
  reviews: Review[];
};

const TYPE_LABELS: Record<string, string> = {
  restaurant: 'Restaurant', beach: 'Beach', bar: 'Bar', viewpoint: 'Viewpoint',
  activity: 'Activity', shop: 'Shop', cafe: 'Café', hotel: 'Hotel',
};

const PRICE = ['', '€', '€€', '€€€', '€€€€'];

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS: Record<string, string> = {
  monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu',
  friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
};

export default async function LocationPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string; id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { tenantSlug, id } = await params;
  const { from } = await searchParams;
  const fromPlan = from === 'plan';
  const supabase = await createClient();

  const { data: rawLocation } = await supabase
    .from('locations')
    .select(`
      *,
      location_images ( id, url, alt, sort_order ),
      reviews ( id, author, rating, body, source, created_at )
    `)
    .eq('id', id)
    .eq('is_published', true)
    .single();

  const location = rawLocation as unknown as LocationFull | null;
  if (!location) notFound();

  const { data: { user } } = await supabase.auth.getUser();

  let isFavourited = false;
  if (user) {
    const { data: fav } = await supabase
      .from('favourites')
      .select('user_id')
      .eq('user_id', user.id)
      .eq('location_id', id)
      .single();
    isFavourited = !!fav;
  }

  const sortedImages = [...(location.location_images ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const openingHours = location.opening_hours as Record<string, string> | null;

  return (
    <div className="min-h-dvh bg-stone-50">
      {/* Image carousel */}
      <div className="relative">
        <ImageCarousel images={sortedImages} locationName={location.name} />

        {/* Back button */}
        <Link
          href={fromPlan ? `/${tenantSlug}/plan` : `/${tenantSlug}`}
          className="absolute top-4 left-4 z-10 flex items-center justify-center w-10 h-10 rounded-full bg-white/90 backdrop-blur shadow-md"
        >
          <ArrowLeft className="w-5 h-5 text-stone-900" />
        </Link>

        {/* Favourite button */}
        <div className="absolute top-4 right-4 z-10">
          <FavouriteButton
            locationId={id}
            tenantId={location.tenant_id}
            tenantSlug={tenantSlug}
            initialFavourited={isFavourited}
            userId={user?.id ?? null}
          />
        </div>
      </div>

      {/* Content */}
      <div className="px-5 pt-5 pb-24 max-w-2xl mx-auto">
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
              <span
                key={tag}
                className="px-2.5 py-1 rounded-full text-xs bg-stone-100 text-stone-600"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Full description */}
        {location.description && (
          <p className="text-stone-700 text-base leading-relaxed mb-6">{location.description}</p>
        )}

        {/* Contact + hours */}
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
              <a href={`tel:${location.phone}`} className="text-sm text-stone-600">
                {location.phone}
              </a>
            </div>
          )}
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

        {/* Mini map */}
        <div className="mb-6">
          <MiniMap lat={location.lat} lng={location.lng} name={location.name} />
        </div>

        {/* Reviews */}
        {location.reviews && location.reviews.length > 0 && (
          <div>
            <h2 className="font-serif text-xl font-semibold text-stone-900 mb-3">Reviews</h2>
            <div className="space-y-3">
              {location.reviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-white rounded-xl p-4 border border-stone-200"
                >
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

      {/* Sticky CTA — hidden when launched from a plan */}
      {!fromPlan && (
        <div className="fixed bottom-0 left-0 right-0 px-5 pb-8 pt-4 bg-gradient-to-t from-stone-50 via-stone-50/95 to-transparent">
          <Link
            href={`/${tenantSlug}/plan?prompt=${encodeURIComponent(`I want to visit ${location.name}`)}`}
            className="flex items-center justify-center w-full py-3.5 rounded-full bg-stone-900 text-white font-medium text-sm"
          >
            Build a day around this
          </Link>
        </div>
      )}
    </div>
  );
}
