import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export default async function LocalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login?redirect=/local');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'local' && profile?.role !== 'admin') {
    redirect('/');
  }

  return (
    <div className="min-h-dvh flex flex-col bg-stone-50">
      <header className="bg-white border-b border-stone-200 px-5 py-3 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-amber-700 uppercase tracking-widest">Guide Creator</p>
        </div>
        <Link
          href="/"
          className="text-xs text-stone-500 hover:text-stone-900 transition-colors flex items-center gap-1"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
          </svg>
          Discover
        </Link>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
