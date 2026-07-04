'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useMotionValue, animate, PanInfo } from 'framer-motion';
import type { LocationImage } from '@/types/database';

type Props = {
  images: LocationImage[];
  locationName: string;
};

export function ImageCarousel({ images, locationName }: Props) {
  const [index, setIndex] = useState(0);
  const carouselX = useMotionValue(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  if (images.length === 0) {
    return (
      <div className="h-72 bg-stone-200 flex items-center justify-center">
        <span className="text-stone-400 text-4xl">📍</span>
      </div>
    );
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const w = carouselRef.current?.offsetWidth ?? window.innerWidth;
    const { offset, velocity } = info;
    let next = index;
    if (offset.x < -40 || velocity.x < -300) next = Math.min(index + 1, images.length - 1);
    else if (offset.x > 40 || velocity.x > 300) next = Math.max(index - 1, 0);
    setIndex(next);
    animate(carouselX, -next * w, { type: 'spring', stiffness: 400, damping: 40 });
  }

  return (
    <div
      ref={carouselRef}
      className="relative h-72 sm:h-96 bg-stone-200 overflow-hidden"
    >
      <motion.div
        className="flex h-full"
        style={{ x: carouselX, width: `${images.length * 100}%` }}
        drag={images.length > 1 ? 'x' : false}
        dragConstraints={{
          left: -(images.length - 1) * (carouselRef.current?.offsetWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 390)),
          right: 0,
        }}
        dragElastic={0.08}
        onDragEnd={onDragEnd}
      >
        {images.map((img, i) => (
          <div
            key={img.id}
            className="relative h-full shrink-0"
            style={{ width: `${100 / images.length}%` }}
          >
            <Image
              src={img.url}
              alt={img.alt || locationName}
              fill
              sizes="100vw"
              className="object-cover pointer-events-none"
              priority={i === 0}
            />
          </div>
        ))}
      </motion.div>

      {images.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 pointer-events-none">
          {images.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === index ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
