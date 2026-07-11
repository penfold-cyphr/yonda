'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'framer-motion';

const STEPS: { video: string; image: string; alt: string; title: string; body: string }[] = [
  {
    video: 'https://assets.mixkit.co/videos/3622/3622-720.mp4',
    image: 'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80',
    alt: 'Locals walking past a vibrant graffiti wall',
    title: 'Guides by locals',
    body: 'Every guide is written by someone who actually lives there — not an algorithm, not a sponsored list.',
  },
  {
    video: 'https://assets.mixkit.co/videos/991/991-720.mp4',
    image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=1200&q=80',
    alt: 'A market vendor arranging fresh produce',
    title: 'Pay them directly',
    body: 'When you buy a guide, the money goes to its local author. Good advice, fairly rewarded.',
  },
  {
    video: 'https://assets.mixkit.co/videos/2168/2168-720.mp4',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80',
    alt: 'A palm tree silhouetted against a sunset over the sea',
    title: 'Plan days with AI',
    body: 'Tell your guide the kind of day you want and it plans the route for you, stop by stop.',
  },
];

const SPLASH_VIDEO = 'https://assets.mixkit.co/videos/4998/4998-720.mp4';
const SPLASH_IMAGE = 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1200&q=80';

const SWIPE_OFFSET = 80;
const SWIPE_VELOCITY = 500;

export const ONBOARDING_KEY = 'yndr_onboarded';

export function Onboarding({ onDone }: { onDone: () => void }) {
  // step -1 = splash, 0..2 = info steps
  const [step, setStep] = useState(-1);
  const [direction, setDirection] = useState(1);

  function finish() {
    try { localStorage.setItem(ONBOARDING_KEY, '1'); } catch {}
    onDone();
  }

  function goNext() {
    if (step >= STEPS.length - 1) { finish(); return; }
    setDirection(1);
    setStep((s) => s + 1);
  }

  function goPrev() {
    if (step <= -1) return;
    setDirection(-1);
    setStep((s) => s - 1);
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -SWIPE_OFFSET || info.velocity.x < -SWIPE_VELOCITY) goNext();
    else if (info.offset.x > SWIPE_OFFSET || info.velocity.x > SWIPE_VELOCITY) goPrev();
  }

  const variants = {
    enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 60 : -60 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -60 : 60 }),
  };

  return (
    <div className="absolute inset-0 z-50 bg-stone-950 text-white flex flex-col">
      <AnimatePresence mode="wait" custom={direction} initial={false}>
        <motion.div
          key={step}
          className="flex-1 flex flex-col touch-pan-y"
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.25 }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.7}
          dragSnapToOrigin
          onDragEnd={onDragEnd}
        >
          {step === -1 ? (
            <div className="relative flex-1 flex flex-col items-center justify-center px-8">
              <StepVideo src={SPLASH_VIDEO} poster={SPLASH_IMAGE} className="opacity-40" />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-stone-950/60 pointer-events-none" />
              <div className="relative text-center">
                <h1 className="font-serif text-5xl font-semibold tracking-tight">Yonda</h1>
                <p className="text-white/60 text-sm mt-3">
                  Travel guides by the people who live there.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Video — two thirds of the slide */}
              <div className="relative shrink-0" style={{ flex: '2 1 0%' }}>
                <StepVideo src={STEPS[step].video} poster={STEPS[step].image} />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-transparent to-stone-950/30 pointer-events-none" />
              </div>
              {/* Copy — remaining third */}
              <div
                className="flex flex-col items-center justify-center px-10 text-center"
                style={{ flex: '1 1 0%' }}
              >
                <h2 className="font-serif text-2xl font-semibold mb-3">{STEPS[step].title}</h2>
                <p className="text-white/60 text-sm leading-relaxed max-w-xs">{STEPS[step].body}</p>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Footer — fixed layout: dots / skip / CTA, heights reserved so nothing jumps */}
      <div className="px-8 pb-12 pointer-events-none">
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
          className={`w-full text-center text-white/40 text-xs py-4 pointer-events-auto ${
            step >= 0 && step < STEPS.length - 1 ? '' : 'invisible'
          }`}
        >
          Skip
        </button>
        <button
          onClick={goNext}
          className={`w-full py-4 rounded-full bg-white text-stone-900 font-medium text-sm pointer-events-auto ${
            step === -1 || step === STEPS.length - 1 ? '' : 'invisible pointer-events-none'
          }`}
        >
          {step === -1 ? 'Get started' : 'Start exploring'}
        </button>
      </div>
    </div>
  );
}

// The `autoPlay` attribute doesn't reliably fire when a <video> is mounted
// dynamically inside an AnimatePresence transition — call play() explicitly.
function StepVideo({ src, poster, className = '' }: { src: string; poster: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    ref.current?.play().catch(() => {});
  }, [src]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
      className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${className}`}
    />
  );
}
