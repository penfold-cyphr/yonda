'use client';

import { useState } from 'react';
import { Heart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { createClient } from '@/lib/supabase/client';

type Props = {
  locationId: string;
  tenantId: string;
  tenantSlug: string;
  initialFavourited: boolean;
  userId: string | null;
};

export function FavouriteButton({
  locationId,
  tenantId,
  tenantSlug,
  initialFavourited,
  userId,
}: Props) {
  const [favourited, setFavourited] = useState(initialFavourited);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function toggle() {
    if (!userId) {
      setShowAuthModal(true);
      return;
    }
    setPending(true);
    const supabase = createClient();
    if (favourited) {
      await supabase.from('favourites').delete().eq('user_id', userId).eq('location_id', locationId);
    } else {
      await supabase.from('favourites').insert({ user_id: userId, location_id: locationId, tenant_id: tenantId });
    }
    setFavourited(!favourited);
    setPending(false);
  }

  return (
    <>
      <button
        onClick={toggle}
        disabled={pending}
        className={`flex items-center justify-center w-10 h-10 rounded-full shadow-md transition-colors ${
          favourited ? 'bg-red-500 text-white' : 'bg-white/90 backdrop-blur text-stone-500'
        }`}
        aria-label={favourited ? 'Remove from favourites' : 'Add to favourites'}
      >
        <Heart className={`w-5 h-5 ${favourited ? 'fill-current' : ''}`} />
      </button>

      <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Sign in to save favourites</DialogTitle>
            <DialogDescription>
              Create a free account to save your favourite places and access them anywhere.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 pt-2">
            <a
              href={`/${tenantSlug}/auth/login?redirect=/${tenantSlug}/location/${locationId}`}
              className="w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm text-center"
            >
              Continue with email
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
