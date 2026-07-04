'use client';

import {
  ForkKnife, Island, Martini, Binoculars, Lightning,
  ShoppingBag, Coffee, Bed, MapPin,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';

const TYPE_LABELS: Record<string, string> = {
  restaurant: 'Restaurants',
  beach: 'Beaches',
  bar: 'Bars',
  viewpoint: 'Views',
  activity: 'Activities',
  shop: 'Shops',
  cafe: 'Cafés',
  hotel: 'Hotels',
};

const TYPE_ICONS: Record<string, Icon> = {
  restaurant: ForkKnife,
  beach: Island,
  bar: Martini,
  viewpoint: Binoculars,
  activity: Lightning,
  shop: ShoppingBag,
  cafe: Coffee,
  hotel: Bed,
};

type Props = {
  types: string[];
  active: string | null;
  onSelect: (type: string | null) => void;
};

export function FilterChips({ types, active, onSelect }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar">
      <button
        onClick={() => onSelect(null)}
        className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
          active === null
            ? 'bg-amber-700 text-white'
            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
        }`}
      >
        All
      </button>
      {types.map((type) => {
        const TypeIcon = TYPE_ICONS[type] ?? MapPin;
        return (
          <button
            key={type}
            onClick={() => onSelect(active === type ? null : type)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
              active === type
                ? 'bg-amber-700 text-white'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <TypeIcon weight="bold" size={13} />
            {TYPE_LABELS[type] ?? type}
          </button>
        );
      })}
    </div>
  );
}
