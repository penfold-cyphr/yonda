import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { TenantProvider } from './TenantProvider';

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const supabase = await createClient();

  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', tenantSlug)
    .eq('is_published', true)
    .single();

  if (!tenant) notFound();

  return <TenantProvider tenant={tenant}>{children}</TenantProvider>;
}
