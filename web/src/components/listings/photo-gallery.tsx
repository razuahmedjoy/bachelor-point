'use client';

import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { useState } from 'react';
import { sizedImage } from '@/lib/images';

/** Main photo with arrows and a thumbnail strip. Keyboard: ← → on the main photo. */
export function PhotoGallery({ images, alt, countLabel }: { images: string[]; alt: string; countLabel: string }) {
  const [index, setIndex] = useState(0);
  const go = (delta: number) => setIndex((i) => (i + delta + images.length) % images.length);

  return (
    <div className="flex flex-col gap-2">
      <div
        className="group relative aspect-[16/10] overflow-hidden rounded-xl bg-surface-muted"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') go(-1);
          if (e.key === 'ArrowRight') go(1);
        }}
        aria-roledescription="carousel"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary serves the sized, optimised image */}
        <img
          src={sizedImage(images[index], 'hero')}
          alt={`${alt} (${index + 1}/${images.length})`}
          className="size-full object-cover"
          fetchPriority={index === 0 ? 'high' : 'auto'}
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-80 transition hover:bg-black/60 group-hover:opacity-100"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-80 transition hover:bg-black/60 group-hover:opacity-100"
            >
              <ChevronRight className="size-5" />
            </button>
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-pill bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
              <Images className="size-3.5" aria-hidden />
              {index + 1} / {images.length} {countLabel}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Photo ${i + 1}`}
              aria-current={i === index}
              className={clsx(
                'h-16 w-20 shrink-0 overflow-hidden rounded-md ring-2 ring-offset-1 transition',
                i === index ? 'ring-brand-500' : 'ring-transparent opacity-75 hover:opacity-100',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- sized by Cloudinary */}
              <img src={sizedImage(src, 'thumb')} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
