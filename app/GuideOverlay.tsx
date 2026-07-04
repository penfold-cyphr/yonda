'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useMotionValue, animate, PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { formatPrice } from '@/lib/reviews';
import { GuideDetail } from './GuideDetail';
import type { Tenant, CommunityProject } from '@/types/database';

type Props = {
  tenant: Tenant | null;
  allTenants: Tenant[];
  isOwned: boolean;
  project?: CommunityProject | null;
  onClose: () => void;
  onGetGuide: (slug: string) => void;
  onViewGuide: (slug: string) => void;
  onPreview: (slug: string) => void;
};

export function GuideOverlay({ tenant, allTenants, isOwned, project, onClose, onGetGuide, onViewGuide, onPreview }: Props) {
  const router = useRouter();
  const y = useMotionValue(typeof window !== 'undefined' ? window.innerHeight : 800);
  const [display, setDisplay] = useState(false);

  useEffect(() => {
    if (!tenant) return;
    setDisplay(true);
    const h = window.innerHeight;
    y.set(h);
    animate(y, 0, { type: 'spring', stiffness: 400, damping: 40 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.slug]);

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

  if (!display || !tenant) return null;

  return (
    <motion.div
      className="absolute inset-0 z-40 bg-stone-50 flex flex-col overflow-hidden"
      style={{ y }}
    >
      {/* Drag handle */}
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

      {/* Close button */}
      <button
        onClick={close}
        className="absolute top-3 right-4 z-30 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto overscroll-contain pb-28">
        <GuideDetail
          tenant={tenant}
          allTenants={allTenants}
          project={project}
          onViewGuide={onViewGuide}
        />
      </div>

      {/* Fixed CTA */}
      <div className="absolute bottom-0 left-0 right-0 px-5 pb-8 pt-4 bg-gradient-to-t from-stone-50 via-stone-50/95 to-transparent pointer-events-none space-y-2">
        {!isOwned && (
          <button
            onClick={() => onPreview(tenant.slug)}
            className="flex items-center justify-center w-full py-3 rounded-full border border-stone-300 bg-white/90 text-stone-700 font-medium text-sm pointer-events-auto"
          >
            Preview the guide
          </button>
        )}
        <button
          onClick={() => {
            close();
            if (isOwned) {
              router.push('/' + tenant.slug);
            } else {
              onGetGuide(tenant.slug);
            }
          }}
          className="flex flex-col items-center justify-center w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm pointer-events-auto"
        >
          {isOwned ? (
            'Open Guide'
          ) : (
            <>
              <span>
                {tenant.price_cents > 0
                  ? `Get Guide · ${formatPrice(tenant.price_cents, tenant.currency)}`
                  : 'Get Guide →'}
              </span>
              {tenant.price_cents > 0 && tenant.author_name && (
                <span className="text-[11px] font-normal text-white/60">
                  Paid directly to {tenant.author_name}
                </span>
              )}
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
