'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Star } from 'lucide-react';
import { MapPin, Path, Trophy, SealCheck } from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { getMockReviews, avgRating, formatPrice } from '@/lib/reviews';
import { SPLIT, computeSplit } from '@/lib/split';
import type { Tenant, CommunityProject } from '@/types/database';

// ---------------------------------------------------------------------------
// Guide type config
//
// Finalized 3-type taxonomy — see docs/DATA_ARCHITECTURE.md §2 for the full
// rationale, the old 4-type → 3-type mapping, and why `geo`'s enum value
// stays as-is while its label becomes "Activity Guide".
// ---------------------------------------------------------------------------

type GuideType = 'location' | 'route' | 'geo';

export const GUIDE_TYPE_INFO: Record<GuideType, {
  label: string;
  tagline: string;
  icon: Icon;
  features: string[];
}> = {
  location: {
    label: 'Location Guide',
    tagline: 'A curated collection of map-pinned recommendations',
    icon: MapPin,
    features: ['Curated spots', 'Insider tips', 'Offline maps'],
  },
  route: {
    label: 'Route Guide',
    tagline: 'A linear trail, unlocking stop by stop',
    icon: Path,
    features: ['Ordered stops', 'Proximity unlock', 'Audio & video'],
  },
  geo: {
    label: 'Activity Guide',
    tagline: 'Challenges and trivia with unlockable rewards',
    icon: Trophy,
    features: ['Challenges', 'Trivia', 'Unlockable rewards'],
  },
};

export function getTypeInfo(type: GuideType | null | undefined) {
  return type ? GUIDE_TYPE_INFO[type] : GUIDE_TYPE_INFO.location;
}

// ---------------------------------------------------------------------------
// Stars
// ---------------------------------------------------------------------------

export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= Math.round(rating) ? 'text-amber-500 fill-amber-500' : 'text-stone-300 fill-stone-300'}
        />
      ))}
    </span>
  );
}

// ---------------------------------------------------------------------------
// The Split — transparent money breakdown, shown wherever a price appears
// ---------------------------------------------------------------------------

export function SplitBlock({
  tenant,
  project,
}: {
  tenant: Tenant;
  project?: CommunityProject | null;
}) {
  if (tenant.price_cents <= 0) return null;
  const split = computeSplit(tenant.price_cents);
  const authorLabel = tenant.author_name ?? 'the author';
  const projectLabel = project?.name ?? 'a local community project';
  return (
    <div className="rounded-2xl bg-stone-50 border border-stone-100 p-3 mb-5">
      <div className="flex h-1.5 rounded-full overflow-hidden mb-2">
        <div className="bg-amber-600" style={{ width: `${SPLIT.author * 100}%` }} />
        <div className="bg-emerald-600" style={{ width: `${SPLIT.project * 100}%` }} />
        <div className="bg-stone-300" style={{ width: `${SPLIT.platform * 100}%` }} />
      </div>
      <p className="text-xs text-stone-500 leading-relaxed">
        <span className="font-medium text-amber-700">{formatPrice(split.author_cents, tenant.currency)}</span> to {authorLabel}
        {' · '}
        <span className="font-medium text-emerald-700">{formatPrice(split.project_cents, tenant.currency)}</span> to {projectLabel}
        {' · '}
        <span className="font-medium text-stone-600">{formatPrice(split.platform_cents, tenant.currency)}</span> to Yonda
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// GuideDetail — the shared body of the overlay and /[tenantSlug]/about
// ---------------------------------------------------------------------------

type Props = {
  tenant: Tenant;
  allTenants: Tenant[];
  project?: CommunityProject | null;
  /** Overlay passes a callback; the about page falls back to route navigation. */
  onViewGuide?: (slug: string) => void;
};

export function GuideDetail({ tenant, allTenants, project, onViewGuide }: Props) {
  const router = useRouter();
  const typeInfo = getTypeInfo(tenant.guide_type);
  const TypeIcon = typeInfo.icon;
  const reviews = getMockReviews(tenant.slug);
  const avg = avgRating(reviews);
  const similar = allTenants.filter((t) => t.slug !== tenant.slug).slice(0, 3);

  return (
    <>
      {/* Hero image */}
      <div className="relative h-64 bg-gradient-to-br from-stone-200 to-stone-300 shrink-0">
        {tenant.hero_image && (
          <Image src={tenant.hero_image} alt={tenant.name} fill sizes="100vw" className="object-cover" priority />
        )}
        <div className="absolute bottom-3 left-4">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white text-xs font-medium">
            <TypeIcon weight="bold" size={11} />
            {typeInfo.label}
          </span>
        </div>
      </div>

      <div className="px-5 pt-4">
        {/* Price + tagline */}
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs text-stone-400 italic">{typeInfo.tagline}</span>
          <span className="text-stone-300">·</span>
          <span className="text-xs text-stone-500">
            {tenant.price_cents > 0 ? formatPrice(tenant.price_cents, tenant.currency) : 'Free'}
          </span>
        </div>

        {/* Title */}
        <h1 className="font-serif text-3xl font-semibold text-stone-900 mb-1">{tenant.name}</h1>

        {/* Overall rating */}
        {reviews.length > 0 && (
          <div className="flex items-center gap-2 mb-3">
            <Stars rating={avg} size={13} />
            <span className="text-sm font-medium text-stone-700">{avg.toFixed(1)}</span>
            <span className="text-xs text-stone-400">({reviews.length} reviews)</span>
          </div>
        )}

        {/* Description */}
        {tenant.description && (
          <p className="text-stone-600 text-base leading-relaxed mb-4">{tenant.description}</p>
        )}

        {/* The Split */}
        <SplitBlock tenant={tenant} project={project} />

        {/* Guide type features */}
        <div className="flex gap-2 mb-6">
          {typeInfo.features.map((f) => (
            <span key={f} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-stone-100 text-stone-600">
              <TypeIcon weight="bold" size={10} />
              {f}
            </span>
          ))}
        </div>

        {/* Author bio */}
        {(tenant.author_name || tenant.author_bio) && (
          <div className="flex gap-3 p-3 rounded-2xl bg-white border border-stone-100 mb-6">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 shrink-0 flex items-center justify-center overflow-hidden">
              {tenant.author_avatar ? (
                <Image src={tenant.author_avatar} alt={tenant.author_name ?? ''} width={40} height={40} className="object-cover" />
              ) : (
                <span className="text-sm font-semibold text-amber-800">
                  {tenant.author_name?.charAt(0) ?? '?'}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                Guide author
                <SealCheck weight="fill" size={12} className="text-emerald-600" />
              </p>
              {tenant.author_name && (
                <p className="text-sm font-semibold text-stone-900">{tenant.author_name}</p>
              )}
              {tenant.author_bio && (
                <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">{tenant.author_bio}</p>
              )}
            </div>
          </div>
        )}

        {/* Community project card */}
        {project && (
          <div className="flex gap-3 p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100 mb-6">
            <div className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-emerald-100">
              {project.photo && (
                <Image src={project.photo} alt={project.name} fill sizes="56px" className="object-cover" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-0.5">
                Funds this local project
              </p>
              <p className="text-sm font-semibold text-stone-900">{project.name}</p>
              {project.description && (
                <p className="text-xs text-stone-500 mt-0.5 leading-relaxed line-clamp-2">{project.description}</p>
              )}
              {project.raised_cents > 0 && (
                <p className="text-xs font-medium text-emerald-700 mt-1">
                  {formatPrice(project.raised_cents, project.currency)} raised so far
                </p>
              )}
            </div>
          </div>
        )}

        {/* Reviews — horizontal carousel */}
        {reviews.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-lg font-semibold text-stone-900">Reviews</h2>
              <div className="flex items-center gap-1.5">
                <Stars rating={avg} size={12} />
                <span className="text-sm font-medium text-stone-600">{avg.toFixed(1)}</span>
              </div>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 -mx-5 px-5 no-scrollbar snap-x snap-mandatory">
              {reviews.map((r, i) => (
                <div
                  key={i}
                  className="flex-none w-72 snap-start p-4 rounded-2xl bg-white border border-stone-100 flex flex-col gap-2"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center shrink-0">
                      <span className="text-xs font-semibold text-stone-500">{r.author.charAt(0)}</span>
                    </div>
                    <span className="text-sm font-medium text-stone-800 truncate">{r.author}</span>
                    <span className="text-xs text-stone-400 ml-auto shrink-0">{r.date}</span>
                  </div>
                  <Stars rating={r.rating} size={12} />
                  <p className="text-sm text-stone-600 leading-relaxed">{r.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Similar guides */}
        {similar.length > 0 && (
          <div className="mb-4">
            <h2 className="font-serif text-lg font-semibold text-stone-900 mb-3">Similar guides</h2>
            <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar">
              {similar.map((t) => {
                const si = getTypeInfo(t.guide_type);
                const SIcon = si.icon;
                return (
                  <button
                    key={t.slug}
                    onClick={() =>
                      onViewGuide ? onViewGuide(t.slug) : router.push(`/${t.slug}/about`)
                    }
                    className="flex-none w-40 rounded-2xl bg-white border border-stone-100 overflow-hidden text-left active:scale-95 transition-transform"
                  >
                    <div className="h-24 bg-gradient-to-br from-stone-100 to-stone-200 relative">
                      {t.hero_image && (
                        <Image src={t.hero_image} alt={t.name} fill sizes="160px" className="object-cover" />
                      )}
                      <div className="absolute bottom-2 left-2">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/40 backdrop-blur-sm text-white text-[10px]">
                          <SIcon weight="bold" size={9} />
                          {si.label}
                        </span>
                      </div>
                    </div>
                    <div className="p-2.5">
                      <p className="text-xs font-semibold text-stone-900 line-clamp-2 leading-snug">{t.name}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
