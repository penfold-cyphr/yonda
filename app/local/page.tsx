import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import type { Tenant } from '@/types/database';

type TenantWithCount = Tenant & { locationCount: number };

// geo's label is "Activity" — see docs/DATA_ARCHITECTURE.md §2.1 for why the
// enum value wasn't renamed to match.
const guideTypeBadgeClass: Record<string, string> = {
  location: 'bg-amber-100 text-amber-800',
  route: 'bg-blue-100 text-blue-800',
  geo: 'bg-emerald-100 text-emerald-800',
};

export default async function LocalDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Fetch tenant memberships with tenant data
  const { data: memberships } = await supabase
    .from('tenant_members')
    .select('tenant_id, role, tenants(*)')
    .eq('user_id', user.id);

  // Extract tenant rows from the join result
  const rawTenants = (memberships ?? []).map(
    (m) => (m as unknown as { tenants: Tenant }).tenants
  ).filter(Boolean);

  // Fetch location counts for each tenant
  const tenants: TenantWithCount[] = await Promise.all(
    rawTenants.map(async (tenant) => {
      const { count } = await supabase
        .from('locations')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenant.id);
      return { ...tenant, locationCount: count ?? 0 };
    })
  );

  return (
    <div className="max-w-2xl mx-auto px-5 pt-10 pb-16">
      <div className="flex items-start justify-between mb-8">
        <div>
          <p className="text-xs text-amber-700 font-semibold uppercase tracking-widest mb-1">
            Guide Creator
          </p>
          <h1 className="font-serif text-2xl font-semibold text-stone-900">My Guides</h1>
        </div>
        <div className="text-right">
          <p className="text-xs text-stone-400 mt-1">Need a new guide?</p>
          <p className="text-xs text-stone-500">Contact your admin to create one.</p>
        </div>
      </div>

      {tenants.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center">
          <p className="font-serif text-lg text-stone-400 mb-2">No guides yet</p>
          <p className="text-sm text-stone-400">
            Your admin needs to create a guide and assign you as an owner or editor.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tenants.map((tenant) => (
            <div
              key={tenant.id}
              className="bg-white rounded-2xl border border-stone-200 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-serif font-semibold text-stone-900 truncate">
                      {tenant.name}
                    </span>
                    {tenant.guide_type && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          guideTypeBadgeClass[tenant.guide_type] ?? 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {tenant.guide_type}
                      </span>
                    )}
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                        tenant.is_published
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {tenant.is_published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-400">
                    /{tenant.slug} · {tenant.locationCount}{' '}
                    {tenant.locationCount === 1 ? 'location' : 'locations'}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link
                    href={`/${tenant.slug}`}
                    className="text-xs px-3 py-1.5 rounded-full border border-stone-300 text-stone-600 hover:bg-stone-50 transition-colors"
                  >
                    View
                  </Link>
                  <Link
                    href={`/${tenant.slug}/admin`}
                    className="text-xs px-3 py-1.5 rounded-full bg-stone-900 text-white hover:bg-stone-700 transition-colors"
                  >
                    Edit
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
