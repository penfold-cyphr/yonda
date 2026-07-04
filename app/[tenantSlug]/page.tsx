import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { MapView } from './MapView';
import type { Tenant } from '@/types/database';

export default async function TenantHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const [{ tenantSlug }, { preview }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', tenantSlug)
    .eq('is_published', true)
    .single();

  if (!tenant) notFound();

  const { data: locations } = await supabase
    .from('locations')
    .select(`
      *,
      location_images ( id, url, alt, sort_order )
    `)
    .eq('tenant_id', tenant.id)
    .eq('is_published', true)
    .order('featured', { ascending: false });

  return (
    <MapView
      tenant={tenant as Tenant}
      locations={locations ?? []}
      preview={preview === '1'}
    />
  );
}
