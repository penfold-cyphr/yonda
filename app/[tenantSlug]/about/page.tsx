import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { GuideDetail } from '@/app/GuideDetail';
import { formatPrice } from '@/lib/reviews';
import type { Tenant, CommunityProject } from '@/types/database';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}): Promise<Metadata> {
  const { tenantSlug } = await params;
  const supabase = await createClient();
  const { data: tenant } = await supabase
    .from('tenants')
    .select('name, description')
    .eq('slug', tenantSlug)
    .eq('is_published', true)
    .single();
  if (!tenant) return {};
  return {
    title: `${tenant.name} — Yonda`,
    description: tenant.description ?? undefined,
  };
}

export default async function GuideAboutPage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const supabase = await createClient();

  const [{ data: tenant }, { data: allTenants }] = await Promise.all([
    supabase.from('tenants').select('*').eq('slug', tenantSlug).eq('is_published', true).single(),
    supabase.from('tenants').select('*').eq('is_published', true),
  ]);

  if (!tenant) notFound();

  // Community project — absent until migration-impact.sql has run
  let project: CommunityProject | null = null;
  if (tenant.community_project_id) {
    const { data } = await supabase
      .from('community_projects')
      .select('*')
      .eq('id', tenant.community_project_id)
      .single();
    project = (data as CommunityProject | null) ?? null;
  }

  const t = tenant as Tenant;

  return (
    <div className="relative min-h-dvh bg-stone-50 max-w-lg mx-auto">
      {/* Back to discover */}
      <Link
        href="/"
        className="absolute top-3 left-4 z-30 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white"
        aria-label="Back to discover"
      >
        ←
      </Link>

      <div className="pb-32">
        <GuideDetail tenant={t} allTenants={(allTenants as Tenant[]) ?? []} project={project} />
      </div>

      {/* Fixed CTA */}
      <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto px-5 pb-8 pt-4 bg-gradient-to-t from-stone-50 via-stone-50/95 to-transparent">
        <Link
          href={`/checkout/${t.slug}`}
          className="flex flex-col items-center justify-center w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm"
        >
          <span>
            {t.price_cents > 0 ? `Get Guide · ${formatPrice(t.price_cents, t.currency)}` : 'Get Guide →'}
          </span>
          {t.price_cents > 0 && t.author_name && (
            <span className="text-[11px] font-normal text-white/60">
              Paid directly to {t.author_name}
            </span>
          )}
        </Link>
      </div>
    </div>
  );
}
