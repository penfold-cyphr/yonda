import { createClient } from '@/lib/supabase/server';
import { PlanClient } from './PlanClient';

export default async function PlanPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenantSlug: string }>;
  searchParams: Promise<{ prompt?: string }>;
}) {
  const { tenantSlug } = await params;
  const { prompt } = await searchParams;

  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, slug, default_lat, default_lng, default_zoom, map_style')
    .eq('slug', tenantSlug)
    .eq('is_published', true)
    .single();

  const { data: { user } } = await supabase.auth.getUser();

  if (!tenant) return null;

  return (
    <PlanClient
      tenant={tenant}
      userId={user?.id ?? null}
      initialPrompt={prompt ?? ''}
    />
  );
}
