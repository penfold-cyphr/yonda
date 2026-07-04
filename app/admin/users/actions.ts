'use server';

import { createClient, createServiceClient } from '@/lib/supabase/server';

type Role = 'admin' | 'user' | 'local';

export async function updateUserRole(userId: string, role: Role): Promise<{ error?: string }> {
  // Verify the caller is an admin
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated' };
  }

  const { data: callerProfile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (callerProfile?.role !== 'admin') {
    return { error: 'Forbidden' };
  }

  // Use service client to bypass RLS and update the target profile
  const service = await createServiceClient();
  const { error } = await service
    .from('profiles')
    .update({ role })
    .eq('id', userId);

  if (error) {
    return { error: error.message };
  }

  return {};
}
