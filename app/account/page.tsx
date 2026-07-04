import { redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/server';
import { LogoutButton } from './LogoutButton';

type FavRow = {
  created_at: string;
  location: {
    id: string; name: string; type: string;
    location_images: { url: string; alt: string; sort_order: number }[];
  } | null;
  tenant: { id: string; slug: string; name: string } | null;
};

type ItineraryRow = {
  id: string; share_slug: string; summary: string; created_at: string;
  tenant: { slug: string; name: string } | null;
};

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/auth/login?redirect=/account');

  const { data: rawFavourites } = await supabase
    .from('favourites')
    .select(`
      created_at,
      location:locations ( id, name, type, location_images ( url, alt, sort_order ) ),
      tenant:tenants ( id, slug, name )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const favourites = (rawFavourites ?? []) as unknown as FavRow[];

  const { data: rawItineraries } = await supabase
    .from('itineraries')
    .select('id, share_slug, summary, created_at, tenant:tenants ( slug, name )')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(20);

  const itineraries = (rawItineraries ?? []) as unknown as ItineraryRow[];

  const byTenant = new Map<string, { tenant: FavRow['tenant']; locations: FavRow[] }>();
  for (const fav of favourites) {
    if (!fav.tenant) continue;
    const tid = fav.tenant.id;
    if (!byTenant.has(tid)) byTenant.set(tid, { tenant: fav.tenant, locations: [] });
    byTenant.get(tid)!.locations.push(fav);
  }

  return (
    <div className="min-h-dvh bg-stone-50">
      <div className="bg-white border-b border-stone-200 px-5 pt-12 pb-5">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-stone-900">My account</h1>
            <p className="text-sm text-stone-500 mt-0.5">{user.email}</p>
          </div>
          <LogoutButton />
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-5 py-6 space-y-8">
        <section>
          <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">Saved places</h2>
          {byTenant.size === 0 ? (
            <p className="text-stone-400 text-sm">No saved places yet. Heart a location to save it here.</p>
          ) : (
            Array.from(byTenant.values()).map(({ tenant, locations }) => (
              <div key={tenant!.id} className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-stone-700">{tenant!.name}</h3>
                  <Link href={`/${tenant!.slug}`} className="text-xs text-amber-700 underline underline-offset-2">
                    View on map
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {locations.map((fav, i) => {
                    if (!fav.location) return null;
                    const img = [...(fav.location.location_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];
                    return (
                      <Link
                        key={i}
                        href={`/${tenant!.slug}/location/${fav.location.id}`}
                        className="rounded-xl overflow-hidden bg-white border border-stone-200"
                      >
                        <div className="relative h-24 bg-stone-100">
                          {img ? (
                            <Image src={img.url} alt={img.alt || fav.location.name} fill sizes="50vw" className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-2xl">📍</div>
                          )}
                        </div>
                        <div className="p-2.5">
                          <p className="text-xs text-amber-700 font-medium">{fav.location.type}</p>
                          <p className="font-serif text-sm font-semibold text-stone-900 truncate">{fav.location.name}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>

        <section>
          <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">My itineraries</h2>
          {itineraries.length === 0 ? (
            <p className="text-stone-400 text-sm">No itineraries yet. Plan a day to save one.</p>
          ) : (
            <div className="space-y-3">
              {itineraries.map((it) => (
                <Link
                  key={it.id}
                  href={`/${it.tenant?.slug}/itinerary/${it.share_slug}`}
                  className="block bg-white rounded-xl p-4 border border-stone-200 hover:border-stone-300 transition-colors"
                >
                  <p className="text-xs text-stone-400 mb-1">{it.tenant?.name}</p>
                  <p className="font-serif text-base text-stone-900 italic">{it.summary}</p>
                  <p className="text-xs text-stone-400 mt-1">{new Date(it.created_at).toLocaleDateString()}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
