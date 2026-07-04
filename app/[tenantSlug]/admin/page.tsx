import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AdminClient } from './AdminClient';
import type { Tenant, LocationWithImages, Review } from '@/types/database';

type ReviewWithLocation = Review & { location: { name: string } | null };

export default async function AdminPage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/auth/login?redirect=/${tenantSlug}/admin`);

  const { data: rawTenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', tenantSlug)
    .single();

  const tenant = rawTenant as Tenant | null;
  if (!tenant) redirect('/');

  const { data: rawMembership } = await supabase
    .from('tenant_members')
    .select('role')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user.id)
    .single();

  const membership = rawMembership as { role: string } | null;
  if (!membership) redirect(`/${tenantSlug}`);

  const { data: rawLocations } = await supabase
    .from('locations')
    .select('*, location_images(id, url, alt, sort_order)')
    .eq('tenant_id', tenant.id)
    .order('name');

  const locations = (rawLocations ?? []) as unknown as LocationWithImages[];

  const { data: rawReviews } = await supabase
    .from('reviews')
    .select('*, location:locations(name)')
    .in('location_id', locations.map((l) => l.id));

  const reviews = (rawReviews ?? []) as unknown as ReviewWithLocation[];

  return (
    <AdminClient
      tenant={tenant}
      locations={locations}
      reviews={reviews}
      role={membership.role as 'owner' | 'editor'}
    />
  );
}
