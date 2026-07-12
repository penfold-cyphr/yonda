'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/';
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  async function sendCode() {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithOtp({ email });
    if (err) setError(err.message);
    else setSent(true);
    setLoading(false);
  }

  async function verifyCode() {
    setVerifying(true);
    setError('');
    const supabase = createClient();
    const { error: err } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    if (err) {
      setError(err.message);
      setVerifying(false);
      return;
    }
    router.push(redirect);
  }

  async function signInWithGoogle() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirect)}`,
      },
    });
  }

  if (sent) {
    return (
      <div className="w-full max-w-sm mx-auto">
        <div className="text-center mb-6">
          <p className="text-2xl mb-3">✉️</p>
          <h2 className="font-serif text-xl font-semibold text-stone-900 mb-2">Enter your code</h2>
          <p className="text-stone-500 text-sm">We sent a 6-digit code to {email}.</p>
        </div>
        <div className="space-y-3">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            autoFocus
            className="w-full px-4 py-3 rounded-xl border border-stone-300 text-center text-lg tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-stone-900"
            onKeyDown={(e) => e.key === 'Enter' && code.length === 6 && verifyCode()}
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            onClick={verifyCode}
            disabled={verifying || code.length !== 6}
            className="w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm disabled:opacity-50"
          >
            {verifying ? 'Verifying…' : 'Verify code'}
          </button>
          <button
            onClick={() => { setSent(false); setCode(''); setError(''); }}
            className="w-full text-center text-xs text-stone-400"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm mx-auto">
      <h1 className="font-serif text-2xl font-semibold text-stone-900 mb-1">Sign in</h1>
      <p className="text-stone-500 text-sm mb-6">Save favourites and access your itineraries.</p>

      <button
        onClick={signInWithGoogle}
        className="w-full flex items-center justify-center gap-3 py-3 rounded-full border border-stone-300 text-stone-800 font-medium text-sm mb-4 hover:bg-stone-50 transition-colors"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
          <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"/>
          <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"/>
          <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
        </svg>
        Continue with Google
      </button>

      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-stone-200" />
        <span className="text-xs text-stone-400">or</span>
        <div className="flex-1 h-px bg-stone-200" />
      </div>

      <div className="space-y-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
          onKeyDown={(e) => e.key === 'Enter' && sendCode()}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        <button
          onClick={sendCode}
          disabled={loading || !email}
          className="w-full py-3 rounded-full bg-stone-900 text-white font-medium text-sm disabled:opacity-50"
        >
          {loading ? 'Sending…' : 'Send code'}
        </button>
      </div>
    </div>
  );
}

function BackButton() {
  const router = useRouter();
  return (
    <button
      onClick={() => router.back()}
      aria-label="Back"
      className="absolute top-4 left-4 w-11 h-11 rounded-full bg-white/90 backdrop-blur shadow-md flex items-center justify-center"
    >
      <ArrowLeft className="w-4 h-4 text-stone-900" />
    </button>
  );
}

export default function LoginPage() {
  return (
    <div className="relative min-h-dvh flex flex-col items-center justify-center px-5 bg-stone-50">
      <BackButton />
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
