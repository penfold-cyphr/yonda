import Link from 'next/link';
import { createServiceClient } from '@/lib/supabase/server';
import { CreateTenantForm } from './CreateTenantForm';

export default async function TenantsPage() {
  // Auth is handled by the admin layout — no redirect needed here
  const service = await createServiceClient();
  const { data: tenants } = await service.from('tenants').select('*').order('created_at', { ascending: false });

  return (
    <div className="min-h-dvh bg-stone-50">
      <div className="max-w-2xl mx-auto px-5 pt-12 pb-12">
        <p className="text-xs text-amber-700 font-semibold uppercase tracking-widest mb-1">Super admin</p>
        <h1 className="font-serif text-2xl font-semibold text-stone-900 mb-6">All tenants</h1>

        <CreateTenantForm />

        <div className="space-y-2 mt-8">
          {(tenants ?? []).map((t) => (
            <div key={t.id} className="bg-white rounded-xl border border-stone-200 p-4 flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-stone-900">{t.name}</span>
                  {!t.is_published && (
                    <span className="text-xs px-1.5 py-0.5 rounded bg-stone-100 text-stone-500">Draft</span>
                  )}
                </div>
                <p className="text-xs text-stone-400 mt-0.5">/{t.slug}</p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/${t.slug}`}
                  className="text-xs px-3 py-1.5 rounded-full border border-stone-300 text-stone-600 hover:bg-stone-50"
                >
                  View
                </Link>
                <Link
                  href={`/${t.slug}/admin`}
                  className="text-xs px-3 py-1.5 rounded-full bg-stone-900 text-white"
                >
                  CMS
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
