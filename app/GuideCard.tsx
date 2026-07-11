'use client';

import Image from 'next/image';
import { getMockReviews, avgRating, formatPrice } from '@/lib/reviews';
import { getTypeInfo } from './GuideDetail';
import type { Tenant } from '@/types/database';

type Props = {
  tenant: Tenant;
  variant?: 'rail' | 'row';
  active?: boolean;
  onClick: () => void;
};

export function GuideCard({ tenant: t, variant = 'row', active = false, onClick }: Props) {
  const reviews = getMockReviews(t.slug);
  const rating = avgRating(reviews);
  const typeInfo = getTypeInfo(t.guide_type);
  const TypeIcon = typeInfo.icon;
  const price = t.price_cents > 0 ? formatPrice(t.price_cents, t.currency) : 'Free';

  if (variant === 'rail') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex-none w-60 snap-start text-left bg-white rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.06),0_4px_12px_rgba(0,0,0,0.05)] border border-stone-100 active:scale-[0.98] transition-transform mb-1"
      >
        <div className="relative w-60 h-40 bg-gradient-to-br from-stone-100 to-stone-200">
          {t.hero_image && (
            <Image src={t.hero_image} alt={t.name} fill sizes="240px" className="object-cover" />
          )}
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-white text-[10px] font-medium">
            <TypeIcon weight="bold" size={9} />
            {typeInfo.label}
          </span>
        </div>
        <div className="px-3 pt-2.5 pb-3">
          <p className="font-serif text-[15px] font-semibold text-stone-900 leading-snug line-clamp-1">{t.name}</p>
          <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1">
            {rating > 0 && (
              <>
                <span className="text-amber-500">★</span>
                <span className="font-medium text-stone-700">{rating.toFixed(1)}</span>
                <span className="text-stone-300">·</span>
              </>
            )}
            <span>{price}</span>
            {t.author_name && (
              <>
                <span className="text-stone-300">·</span>
                <span className="truncate text-stone-400">by {t.author_name}</span>
              </>
            )}
          </p>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex gap-3 p-3 rounded-2xl transition-colors text-left ${
        active ? 'bg-stone-100' : 'hover:bg-stone-50'
      }`}
    >
      <div className="relative w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-stone-100 to-stone-200">
        {t.hero_image && (
          <Image src={t.hero_image} alt={t.name} fill sizes="80px" className="object-cover" />
        )}
      </div>
      <div className="flex-1 min-w-0 self-center">
        <p className="font-serif text-base font-semibold text-stone-900 truncate">{t.name}</p>
        <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1">
          {rating > 0 && (
            <>
              <span className="text-amber-500">★</span>
              <span className="font-medium text-stone-700">{rating.toFixed(1)}</span>
              <span className="text-stone-300">·</span>
            </>
          )}
          <span>{price}</span>
          {t.author_name && (
            <>
              <span className="text-stone-300">·</span>
              <span className="truncate text-stone-400">by {t.author_name}</span>
            </>
          )}
        </p>
        {t.description && (
          <p className="text-xs text-stone-400 mt-1 line-clamp-2">{t.description}</p>
        )}
      </div>
    </button>
  );
}
