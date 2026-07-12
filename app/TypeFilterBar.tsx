'use client';

import { Heart } from '@phosphor-icons/react';
import { GUIDE_TYPE_INFO } from './GuideDetail';

const TYPES = Object.entries(GUIDE_TYPE_INFO) as [
  keyof typeof GUIDE_TYPE_INFO,
  (typeof GUIDE_TYPE_INFO)[keyof typeof GUIDE_TYPE_INFO],
][];

export function TypeFilterBar({
  active,
  onChange,
  className = '',
}: {
  active: string | null;
  onChange: (type: string | null) => void;
  className?: string;
}) {
  return (
    <div className={`flex gap-2 overflow-x-auto no-scrollbar ${className}`}>
      <Chip label="All" selected={active === null} onClick={() => onChange(null)} />
      <Chip
        label="Saved"
        icon={<Heart weight={active === 'saved' ? 'fill' : 'bold'} size={12} />}
        selected={active === 'saved'}
        onClick={() => onChange(active === 'saved' ? null : 'saved')}
      />
      {TYPES.map(([key, info]) => {
        const Icon = info.icon;
        return (
          <Chip
            key={key}
            label={info.label.replace(' Guide', '')}
            icon={<Icon weight="bold" size={12} />}
            selected={active === key}
            onClick={() => onChange(active === key ? null : key)}
          />
        );
      })}
    </div>
  );
}

function Chip({
  label,
  icon,
  selected,
  onClick,
}: {
  label: string;
  icon?: React.ReactNode;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-none inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-colors border ${
        selected
          ? 'bg-stone-900 text-white border-stone-900'
          : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
