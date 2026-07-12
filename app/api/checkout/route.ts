// Stub checkout — records the purchase in the ledger with the computed split.
// When Stripe lands, this becomes the create-payment-intent endpoint and the
// ledger insert moves to the webhook.

import { NextRequest, NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { computeSplit, roundUpTarget } from '@/lib/split';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { tenantId, roundup, userId } = body;

  if (!tenantId) {
    return NextResponse.json({ error: 'tenantId is required' }, { status: 400 });
  }
  // A guide purchase must be tied to an account — the checkout page already
  // redirects unauthenticated visitors to sign in, this is defense in depth.
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }

  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // select('*') so the query survives pre-migration schemas — the impact
  // columns are read defensively below.
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('id', tenantId)
    .eq('is_published', true)
    .single();

  if (!tenant) return NextResponse.json({ error: 'Guide not found' }, { status: 404 });

  const base = tenant.price_cents;
  const roundupCents = roundup ? roundUpTarget(base) - base : 0;
  const split = computeSplit(base);

  // Ledger insert — best-effort until migration-impact.sql has run
  const { error: insertError } = await supabase.from('purchases').insert({
    tenant_id: tenant.id,
    user_id: userId,
    total_cents: base + roundupCents,
    author_cents: split.author_cents,
    project_cents: split.project_cents + roundupCents,
    platform_cents: split.platform_cents,
    roundup_cents: roundupCents,
    currency: tenant.currency,
    project_id: tenant.community_project_id ?? null,
    status: 'test',
  });

  if (insertError) {
    // Table missing pre-migration, or transient failure — the unlock still
    // succeeds client-side; log so it's visible during development.
    console.error('purchases insert failed:', insertError.message);
  } else if (tenant.community_project_id) {
    // Keep the project's running total in sync (fine for test mode; becomes a
    // DB trigger when real payments land).
    const { data: project } = await supabase
      .from('community_projects')
      .select('raised_cents')
      .eq('id', tenant.community_project_id)
      .single();
    if (project) {
      await supabase
        .from('community_projects')
        .update({ raised_cents: project.raised_cents + split.project_cents + roundupCents })
        .eq('id', tenant.community_project_id);
    }
  }

  return NextResponse.json({ ok: true });
}
