import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const adminIds = (process.env.SUPER_ADMIN_USER_IDS ?? '').split(',').map((id) => id.trim());
  if (!adminIds.includes(user.id)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { name, slug, ownerEmail } = await req.json();
  if (!name?.trim() || !slug?.trim()) {
    return NextResponse.json({ error: 'name and slug are required' }, { status: 400 });
  }

  const service = await createServiceClient();

  const { data: tenant, error } = await service
    .from('tenants')
    .insert({ name, slug, is_published: false })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Look up owner by email and assign
  if (ownerEmail?.trim()) {
    const { data: ownerList } = await service.auth.admin.listUsers();
    const owner = ownerList?.users?.find((u) => u.email === ownerEmail.trim());
    if (owner) {
      await service.from('tenant_members').insert({
        tenant_id: tenant.id,
        user_id: owner.id,
        role: 'owner',
      });
    }
  }

  return NextResponse.json(tenant);
}
