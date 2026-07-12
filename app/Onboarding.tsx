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
    body: "Tell Yonda the kind of day you want and we'll plan the route for you, stop by stop.",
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

  // Carousel slide — full-width push, no fade, so the outgoing and incoming
  // videos visibly pass each other like a real swipeable carousel.
  const variants = {
    enter: (dir: number) => ({ x: dir > 0 ? '100%' : '-100%' }),
    center: { x: 0 },
    exit: (dir: number) => ({ x: dir > 0 ? '-100%' : '100%' }),
  };

  return (
    <div className="absolute inset-0 z-50 bg-stone-950 text-white flex flex-col">
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence custom={direction} initial={false}>
          <motion.div
            key={step}
            className="absolute inset-0 flex flex-col touch-pan-y"
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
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
                <h1 className="font-logo text-5xl tracking-tight">Yonda</h1>
                <p className="text-white/60 text-sm mt-3">
                  Travel guides by the people who live there.
                </p>
              </div>
            </div>
          ) : (
            // Video fills the whole slide (≈90% of the screen — the footer
            // below takes the rest); the gradient + copy sit low, overlaid
            // on the video rather than in a separate block beneath it.
            <div className="relative flex-1">
              <StepVideo src={STEPS[step].video} poster={STEPS[step].image} />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/25 to-transparent pointer-events-none" />
              <div className="absolute bottom-0 left-0 right-0 px-10 pb-10 text-center">
                <h2 className="font-serif text-2xl font-semibold mb-3">{STEPS[step].title}</h2>
                <p className="text-white/70 text-sm leading-relaxed max-w-xs mx-auto">{STEPS[step].body}</p>
              </div>
            </div>
          )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer — one slot, not two rows: dots sit inline where the CTA
          would be on the first 3 slides, then the "Start exploring" CTA
          takes that same slot (dots hidden) on the final slide. */}
      <div className="px-8 pb-12 pointer-events-none">
        {step === STEPS.length - 1 ? (
          <button
            onClick={finish}
            className="w-full py-4 rounded-full bg-white text-stone-900 font-medium text-sm pointer-events-auto"
          >
            Start exploring
          </button>
        ) : (
          <div className="flex items-center justify-center gap-2" style={{ height: 52 }}>
            {Array.from({ length: STEPS.length + 1 }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === step + 1 ? 'w-6 bg-amber-400' : 'w-1.5 bg-white/25'
                }`}
              />
            ))}
          </div>
        )}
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
