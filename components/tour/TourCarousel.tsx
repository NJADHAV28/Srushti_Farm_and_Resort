'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import type { Room } from '@/lib/types';
import { Icon } from '@/components/ui/Icon';
import { RoomInfo } from './RoomInfo';
import { useT } from '@/components/i18n/I18nProvider';

/**
 * Fallback for devices without (fast) WebGL: a CSS 3D ring carousel.
 * With prefers-reduced-motion it becomes a plain horizontal scroll-snap list (no motion at all).
 */
export function TourCarousel({ rooms, reduced = false }: { rooms: Room[]; reduced?: boolean }) {
  const t = useT();
  const [i, setI] = useState(0);
  const start = useRef<number | null>(null);
  const n = rooms.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);

  if (reduced) {
    return (
      <div className="pb-24">
        <ul className="container-x flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4" aria-label={t.tour.title}>
          {rooms.map((r, idx) => (
            <li key={r.id} className="w-[85vw] max-w-md shrink-0 snap-center overflow-hidden rounded-4xl">
              <div className="relative aspect-[4/3]">
                <Image src={r.imageUrl} alt={r.imageAlt} fill sizes="(max-width: 768px) 85vw, 448px" className="object-cover" />
              </div>
              <div className="-mt-10 px-3 pb-3">
                <RoomInfo room={r} index={idx} total={n} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const angle = 360 / n;
  const radius = `calc(min(78vw, 560px) * ${(0.5 / Math.tan(Math.PI / n)).toFixed(3)} + 40px)`;

  return (
    <div
      className="pb-24"
      role="region"
      aria-roledescription="carousel"
      aria-label={t.tour.title}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <div
        className="relative mx-auto h-[min(60vw,420px)] w-full overflow-hidden [perspective:1600px]"
        onPointerDown={(e) => (start.current = e.clientX)}
        onPointerUp={(e) => {
          if (start.current == null) return;
          const dx = e.clientX - start.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          start.current = null;
        }}
      >
        <div
          className="absolute left-1/2 top-1/2 h-[min(58vw,400px)] w-[min(78vw,560px)] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] [transform-style:preserve-3d]"
          style={{ transform: `translate(-50%,-50%) translateZ(calc(-1 * ${radius})) rotateY(${-i * angle}deg)` }}
        >
          {rooms.map((r, idx) => (
            <figure
              key={r.id}
              className={`absolute inset-0 overflow-hidden rounded-3xl shadow-2xl transition-[filter,opacity] duration-700 [backface-visibility:hidden] ${idx === i ? '' : 'opacity-60 blur-[2px]'}`}
              style={{ transform: `rotateY(${idx * angle}deg) translateZ(${radius})` }}
              aria-hidden={idx !== i}
            >
              <Image src={r.imageUrl} alt={r.imageAlt} fill sizes="(max-width: 768px) 78vw, 560px" className="object-cover" loading="lazy" />
            </figure>
          ))}
        </div>
      </div>
      <div className="container-x mt-8 grid items-start gap-6 md:grid-cols-[minmax(0,32rem)_auto] md:justify-between">
        <div aria-live="polite">
          <RoomInfo room={rooms[i]} index={i} total={n} />
        </div>
        <div className="flex gap-2">
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full border border-white/20 hover:border-blush-300" onClick={() => go(-1)} aria-label={t.tour.prev}>
            <Icon name="arrowLeft" />
          </button>
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full border border-white/20 hover:border-blush-300" onClick={() => go(1)} aria-label={t.tour.next}>
            <Icon name="arrow" />
          </button>
        </div>
      </div>
    </div>
  );
}
