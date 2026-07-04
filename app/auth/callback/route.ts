import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const redirectParam = searchParams.get('redirect');

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);

    // If explicit redirect param provided, honour it
    if (redirectParam) {
      return NextResponse.redirect(`${origin}${redirectParam}`);
    }

    // Otherwise route by role
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role === 'admin') {
        return NextResponse.redirect(`${origin}/admin/tenants`);
      }
      if (profile?.role === 'local') {
        return NextResponse.redirect(`${origin}/local`);
      }
    }
  }

  // Default: home
  return NextResponse.redirect(`${origin}${redirectParam ?? '/'}`);
}
