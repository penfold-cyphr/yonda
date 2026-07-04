'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check } from 'lucide-react';
import { CircleNotch } from '@phosphor-icons/react';
import { formatPrice } from '@/lib/reviews';
import { SPLIT, computeSplit, roundUpTarget } from '@/lib/split';
import { addLocalGuide } from '@/lib/guides';
import type { Tenant, CommunityProject } from '@/types/database';

type Props = {
  tenant: Tenant;
  project: CommunityProject | null;
  userId: string | null;
  userEmail: string | null;
};

export function CheckoutClient({ tenant, project, userId, userEmail }: Props) {
  const router = useRouter();
  const [roundUp, setRoundUp] = useState(false);
  const [email, setEmail] = useState(userEmail ?? '');
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const base = tenant.price_cents;
  const target = roundUpTarget(base);
  const roundupCents = roundUp ? target - base : 0;
  const total = base + roundupCents;
  const split = computeSplit(base);
  const projectTotal = split.project_cents + roundupCents;
  const fmt = (c: number) => formatPrice(c, tenant.currency);

  async function pay() {
    setPaying(true);
    setError('');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: tenant.id,
          roundup: roundUp,
          email: email || undefined,
          userId: userId ?? undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'Payment failed');
      }
      addLocalGuide(tenant.slug);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setPaying(false);
    }
  }

  // -------------------------------------------------------------------------
  // Success — the milestone tracker
  // -------------------------------------------------------------------------
  if (done) {
    const milestones: { label: string; done: boolean }[] = [
      { label: 'Guide unlocked', done: true },
      { label: `${fmt(split.author_cents)} sent to ${tenant.author_name ?? 'the author'}`, done: true },
      {
        label: project
          ? `${fmt(projectTotal)} pooled for ${project.name}`
          : `${fmt(projectTotal)} pooled for a local project`,
        done: false,
      },
      { label: "Project update — you'll hear when it lands", done: false },
    ];
    return (
      <div className="min-h-dvh bg-stone-50 max-w-lg mx-auto flex flex-col px-6 pt-16 pb-10">
        <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mb-5">
          <Check className="w-7 h-7 text-emerald-700" />
        </div>
        <h1 className="font-serif text-2xl font-semibold text-stone-900 mb-1">You&apos;re in.</h1>
        <p className="text-sm text-stone-500 mb-8">{tenant.name} is yours — here&apos;s where your money went.</p>

        <ol className="space-y-0 mb-10">
          {milestones.map((m, i) => (
            <li key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                    m.done ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-400'
                  }`}
                >
                  {m.done ? <Check className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-current" />}
                </div>
                {i < milestones.length - 1 && (
                  <div className={`w-0.5 flex-1 min-h-6 ${m.done ? 'bg-emerald-600' : 'bg-stone-200'}`} />
                )}
              </div>
              <p className={`text-sm pb-6 ${m.done ? 'text-stone-900 font-medium' : 'text-stone-400'}`}>
                {m.label}
              </p>
            </li>
          ))}
        </ol>

        <button
          onClick={() => router.push('/' + tenant.slug)}
          className="w-full py-3.5 rounded-full bg-stone-900 text-white font-medium text-sm"
        >
          Open your guide
        </button>
        <Link href="/" className="text-center text-xs text-stone-400 mt-4">
          Back to discover
        </Link>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Checkout form
  // -------------------------------------------------------------------------
  return (
    <div className="min-h-dvh bg-stone-50 max-w-lg mx-auto flex flex-col px-5 pt-4 pb-10">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.back()}
          className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4 text-stone-700" />
        </button>
        <h1 className="font-serif text-xl font-semibold text-stone-900">Checkout</h1>
      </div>

      {/* Order summary */}
      <div className="flex gap-3 p-3 rounded-2xl bg-white border border-stone-100 mb-4">
        <div className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-stone-100">
          {tenant.hero_image && (
            <Image src={tenant.hero_image} alt={tenant.name} fill sizes="64px" className="object-cover" />
          )}
        </div>
        <div className="flex-1 min-w-0 self-center">
          <p className="font-serif text-base font-semibold text-stone-900 truncate">{tenant.name}</p>
          {tenant.author_name && (
            <p className="text-xs text-stone-400 mt-0.5">by {tenant.author_name}</p>
          )}
        </div>
        <p className="self-center text-sm font-semibold text-stone-900">{fmt(base)}</p>
      </div>

      {/* The Split — receipt style */}
      <div className="rounded-2xl bg-white border border-stone-100 p-4 mb-4">
        <div className="flex h-1.5 rounded-full overflow-hidden mb-3">
          <div className="bg-amber-600" style={{ width: `${SPLIT.author * 100}%` }} />
          <div className="bg-emerald-600" style={{ width: `${SPLIT.project * 100}%` }} />
          <div className="bg-stone-300" style={{ width: `${SPLIT.platform * 100}%` }} />
        </div>
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone-500">To {tenant.author_name ?? 'the author'}</dt>
            <dd className="font-medium text-amber-700">{fmt(split.author_cents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-500">To {project?.name ?? 'a local project'}</dt>
            <dd className="font-medium text-emerald-700">{fmt(projectTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-500">To Yonda</dt>
            <dd className="font-medium text-stone-600">{fmt(split.platform_cents)}</dd>
          </div>
        </dl>
      </div>

      {/* Round-up toggle */}
      {project && target > base && (
        <label className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 mb-4 cursor-pointer">
          <input
            type="checkbox"
            checked={roundUp}
            onChange={(e) => setRoundUp(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-emerald-600"
          />
          <span className="text-sm text-stone-700 leading-snug">
            Round up to <span className="font-semibold">{fmt(target)}</span> — the extra{' '}
            <span className="font-semibold text-emerald-700">{fmt(target - base)}</span> goes to {project.name}
          </span>
        </label>
      )}

      {/* Email — becomes the account on first payment */}
      {!userId && (
        <div className="mb-4">
          <label className="text-sm font-medium text-stone-700 block mb-2">Email for your receipt</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-stone-900"
          />
          <p className="text-xs text-stone-400 mt-1.5">
            We&apos;ll send your receipt and a sign-in link — no password needed.
          </p>
        </div>
      )}

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3 mb-4">{error}</p>}

      <div className="mt-auto pt-4">
        <button
          onClick={pay}
          disabled={paying}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-full bg-stone-900 text-white font-medium text-sm disabled:opacity-60"
        >
          {paying ? (
            <>
              <CircleNotch size={16} className="animate-spin" />
              Processing…
            </>
          ) : (
            `Pay ${fmt(total)}`
          )}
        </button>
        <p className="text-center text-[11px] text-stone-400 mt-3">
          Test mode — no card is charged yet. Stripe checkout lands here.
        </p>
      </div>
    </div>
  );
}
