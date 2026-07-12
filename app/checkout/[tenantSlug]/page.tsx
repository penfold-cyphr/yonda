import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { CheckoutClient } from './CheckoutClient';
import type { Tenant, CommunityProject } from '@/types/database';

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const supabase = await createClient();

  // A guide purchase is tied to an account (ownership, receipts, the impact
  // ledger) — sign in is required before checkout, not deferred to it.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/login?redirect=${encodeURIComponent(`/checkout/${tenantSlug}`)}`);
  }

  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', tenantSlug)
    .eq('is_published', true)
    .single();

  if (!tenant) notFound();

  let project: CommunityProject | null = null;
  if (tenant.community_project_id) {
    const { data } = await supabase
      .from('community_projects')
      .select('*')
      .eq('id', tenant.community_project_id)
      .single();
    project = (data as CommunityProject | null) ?? null;
  }

  return (
    <CheckoutClient
      tenant={tenant as Tenant}
      project={project}
      userId={user.id}
      userEmail={user.email ?? null}
    />
  );
}
