'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';

const STEPS: { image: string; alt: string; title: string; body: string }[] = [
  {
    image: 'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80',
    alt: 'Carnival masqueraders in costume',
    title: 'Guides by locals',
    body: 'Every guide is written by someone who actually lives there — not an algorithm, not a sponsored list.',
  },
  {
    image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=1200&q=80',
    alt: 'A local potter at the wheel',
    title: 'Pay them directly',
    body: 'When you buy a guide, the money goes to its local author. Good advice, fairly rewarded.',
  },
  {
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80',
    alt: 'A quiet beach at golden hour',
    title: 'Plan days with AI',
    body: 'Tell your guide the kind of day you want and it plans the route for you, stop by stop.',
  },
];

const SPLASH_IMAGE = 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1200&q=80';

export const ONBOARDING_KEY = 'yndr_onboarded';

export function Onboarding({ onDone }: { onDone: () => void }) {
  // step -1 = splash, 0..2 = info steps
  const [step, setStep] = useState(-1);

  function finish() {
    try { localStorage.setItem(ONBOARDING_KEY, '1'); } catch {}
    onDone();
  }

  return (
    <div className="absolute inset-0 z-50 bg-stone-950 text-white flex flex-col">
      <AnimatePresence mode="wait">
        {step === -1 ? (
          <motion.div
            key="splash"
            className="relative flex-1 flex flex-col items-center justify-center px-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.4 }}
          >
            <Image
              src={SPLASH_IMAGE}
              alt=""
              fill
              sizes="100vw"
              priority
              className="object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-stone-950/60" />
            <div className="relative text-center">
              <h1 className="font-serif text-5xl font-semibold tracking-tight">Yonda</h1>
              <p className="text-white/60 text-sm mt-3">
                Travel guides by the people who live there.
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={step}
            className="flex-1 flex flex-col"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.25 }}
          >
            {/* Step image */}
            <div className="relative h-[46vh] shrink-0">
              <Image
                src={STEPS[step].image}
                alt={STEPS[step].alt}
                fill
                sizes="100vw"
                priority
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-transparent to-stone-950/30" />
            </div>
            <div className="flex-1 flex flex-col items-center justify-center px-10 text-center -mt-6">
              <h2 className="font-serif text-2xl font-semibold mb-3">{STEPS[step].title}</h2>
              <p className="text-white/60 text-sm leading-relaxed max-w-xs">{STEPS[step].body}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer — fixed layout: dots / skip / CTA, heights reserved so nothing jumps */}
      <div className="px-8 pb-12">
        <div className={`flex justify-center gap-2 h-1.5 ${step < 0 ? 'invisible' : ''}`}>
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step ? 'w-6 bg-amber-400' : 'w-1.5 bg-white/25'
              }`}
            />
          ))}
        </div>
        <button
          onClick={finish}
          className={`w-full text-center text-white/40 text-xs py-4 ${
            step >= 0 && step < STEPS.length - 1 ? '' : 'invisible'
          }`}
        >
          Skip
        </button>
        <button
          onClick={() => (step >= STEPS.length - 1 ? finish() : setStep(step + 1))}
          className="w-full py-4 rounded-full bg-white text-stone-900 font-medium text-sm"
        >
          {step === -1 ? 'Get started' : step >= STEPS.length - 1 ? 'Start exploring' : 'Next'}
        </button>
      </div>
    </div>
  );
}
