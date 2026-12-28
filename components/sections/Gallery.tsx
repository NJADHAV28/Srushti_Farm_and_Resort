'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { GalleryImage } from '@/lib/types';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { useLang, useT } from '@/components/i18n/I18nProvider';
import { localize } from '@/lib/i18n';
import manifest from '@/lib/media-manifest.json';

const CATS = ['all', 'rooms', 'pool', 'lawn', 'dining', 'exterior'] as const;
type Cat = (typeof CATS)[number];
const blur = (url: string) => (manifest as Record<string, { blurDataURL: string }>)[url]?.blurDataURL;
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Expanding-panel gallery.
 *  • Desktop: photos stand side by side as slim vertical panels; the active one opens wide with its
 *    caption. Hover / focus / arrow keys choose a panel, it gently auto-advances, click opens the viewer.
 *  • Phones: a swipeable card deck with counter + progress bar.
 */
export function Gallery({ images }: { images: GalleryImage[] }) {
  const t = useT();
  const lang = useLang();
  const reduce = useReducedMotion();
  const alt = (g: GalleryImage) => localize(g, 'alt', lang);
  const [cat, setCat] = useState<Cat>('all');
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const [deckIndex, setDeckIndex] = useState(0);
  const deck = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  const shown = useMemo(() => (cat === 'all' ? images : images.filter((i) => i.category === cat)), [cat, images]);
  const cats = CATS.filter((c) => c === 'all' || images.some((i) => i.category === c));
  const n = shown.length;

  const choose = (c: Cat) => {
    setCat(c);
    setActive(0);
    setDeckIndex(0);
    deck.current?.scrollTo({ left: 0 });
  };

  // Only auto-advance while the section is on screen and not being interacted with.
  useEffect(() => {
    if (!section.current) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(section.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (reduce || paused || !inView || viewer != null || n < 2) return;
    const id = setInterval(() => setActive((a) => (a + 1) % n), 4200);
    return () => clearInterval(id);
  }, [reduce, paused, inView, viewer, n]);

  // Viewer keyboard support
  const step = useCallback((d: number) => setViewer((v) => (v == null ? v : (v + d + n) % n)), [n]);
  useEffect(() => {
    if (viewer == null) return;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewer(null);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [viewer, step]);

  // Mobile deck: track which card is centred.
  const onDeckScroll = () => {
    const el = deck.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    if (!card) return;
    setDeckIndex(Math.min(n - 1, Math.round(el.scrollLeft / (card.offsetWidth + 12))));
  };

  const touch = useRef<number | null>(null);

  if (!images.length) return null;

  return (
    <section id="gallery" ref={section} className="section overflow-hidden" aria-labelledby="gallery-title">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <Reveal>
            <p className="eyebrow">{t.gallery.eyebrow}</p>
            <h2 id="gallery-title" className="h-display mt-3 text-4xl sm:text-5xl">
              {t.gallery.title}
            </h2>
          </Reveal>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label={t.gallery.filter}>
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={cat === c}
                onClick={() => choose(c)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${cat === c ? 'bg-ink text-bg' : 'border border-ink/15 hover:border-ink'}`}
              >
                {t.gallery.cats[c]}
                <span className="ml-1.5 text-xs opacity-80">{c === 'all' ? images.length : images.filter((i) => i.category === c).length}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Desktop: expanding panels */}
        <div
          className="mt-12 hidden h-[clamp(420px,62vh,600px)] gap-2 md:flex"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          role="listbox"
          aria-label={t.gallery.title}
          aria-activedescendant={shown[active] ? `gal-${shown[active].id}` : undefined}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') setActive((a) => (a + 1) % n);
            if (e.key === 'ArrowLeft') setActive((a) => (a - 1 + n) % n);
            if (e.key === 'Enter') setViewer(active);
          }}
        >
          {shown.map((img, i) => {
            const isActive = i === active;
            return (
              <div
                key={img.id}
                id={`gal-${img.id}`}
                role="option"
                aria-selected={isActive}
                aria-label={`${pad(i + 1)} — ${alt(img)}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => (isActive ? setViewer(i) : setActive(i))}
                className="group relative min-w-0 cursor-pointer overflow-hidden rounded-4xl bg-wine-900 text-cream-50 transition-[flex-grow] duration-700 ease-[cubic-bezier(.16,1,.3,1)]"
                style={{ flexGrow: isActive ? 7 : 1, flexBasis: 0 }}
              >
                <Image
                  src={img.url}
                  alt=""
                  fill
                  sizes={isActive ? '(max-width: 1320px) 60vw, 800px' : '160px'}
                  placeholder={blur(img.url) ? 'blur' : 'empty'}
                  blurDataURL={blur(img.url)}
                  className={`object-cover transition-[transform,filter] duration-700 ${isActive ? 'scale-100' : 'scale-110 saturate-[.7] group-hover:saturate-100'}`}
                />
                <span className={`absolute inset-0 bg-gradient-to-t from-wine-950/85 via-wine-950/10 to-transparent transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-60'}`} />
                {/* collapsed: vertical label */}
                <span
                  className={`absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-semibold uppercase tracking-widest2 transition-opacity duration-300 [writing-mode:vertical-rl] ${isActive ? 'opacity-0' : 'opacity-90'}`}
                  style={{ transform: 'translateX(-50%) rotate(180deg)' }}
                  aria-hidden
                >
                  {t.gallery.cats[img.category]}
                </span>
                {/* expanded: caption */}
                <span className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-7 transition-[opacity,transform] duration-500 ${isActive ? 'translate-y-0 opacity-100 delay-200' : 'pointer-events-none translate-y-4 opacity-0'}`}>
                  <span className="max-w-md">
                    <span className="block text-xs font-semibold uppercase tracking-widest2 text-blush-200">{t.gallery.cats[img.category]}</span>
                    <span className="mt-2 block font-serif text-2xl leading-snug">{alt(img)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setViewer(i);
                      }}
                      aria-label={`${t.gallery.open}: ${alt(img)}`}
                      tabIndex={isActive ? 0 : -1}
                      className="grid h-12 w-12 place-items-center rounded-full bg-cream-50 text-wine-950 transition-transform hover:scale-110"
                    >
                      <Icon name="plus" className="h-5 w-5" />
                    </button>
                  </span>
                </span>
              </div>
            );
          })}
        </div>
        {/* Desktop progress */}
        <div className="mt-5 hidden items-center gap-4 md:flex" aria-hidden>
          <span className="font-serif text-sm tabular-nums text-muted">{pad(active + 1)} / {pad(n)}</span>
          <div className="h-px flex-1 bg-ink/10">
            <div className="h-px bg-ink transition-[width] duration-700" style={{ width: `${((active + 1) / Math.max(1, n)) * 100}%` }} />
          </div>
        </div>
      </div>

      {/* Phones: swipe deck */}
      <div className="md:hidden">
        <ul ref={deck} onScroll={onDeckScroll} className="no-scrollbar mt-10 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2" aria-label={t.gallery.title}>
          {shown.map((img, i) => (
            <li key={img.id} className="w-[82vw] shrink-0 snap-start">
              <button type="button" onClick={() => setViewer(i)} className="relative block aspect-[4/5] w-full overflow-hidden rounded-4xl text-left text-cream-50" aria-label={`${t.gallery.open}: ${alt(img)}`}>
                <Image src={img.url} alt={alt(img)} fill sizes="82vw" placeholder={blur(img.url) ? 'blur' : 'empty'} blurDataURL={blur(img.url)} className="object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-wine-950/80 via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-cream-50/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-wine-950">{t.gallery.cats[img.category]}</span>
                <span className="absolute inset-x-0 bottom-0 p-5 font-serif text-xl leading-snug">{alt(img)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="container-x mt-4 flex items-center gap-4" aria-hidden>
          <span className="font-serif text-sm tabular-nums text-muted">{pad(deckIndex + 1)} / {pad(n)}</span>
          <div className="h-px flex-1 bg-ink/10"><div className="h-px bg-ink transition-[width] duration-300" style={{ width: `${((deckIndex + 1) / Math.max(1, n)) * 100}%` }} /></div>
        </div>
      </div>

      {/* Viewer */}
      <AnimatePresence>
        {viewer != null && shown[viewer] && (
          <motion.div
            ref={dialog}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={t.gallery.viewer}
            className="fixed inset-0 z-[70] flex flex-col bg-wine-950/95 text-cream-50 outline-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touch.current == null) return;
              const dx = e.changedTouches[0].clientX - touch.current;
              if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
              touch.current = null;
            }}
          >
            <div className="flex items-center justify-between px-4 py-4 sm:px-8">
              <span className="font-serif text-lg tabular-nums">{pad(viewer + 1)} / {pad(n)}</span>
              <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" onClick={() => setViewer(null)} aria-label={t.gallery.close}>
                <Icon name="close" />
              </button>
            </div>
            <div className="relative flex-1">
              <motion.div key={shown[viewer].id} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }} className="absolute inset-4 sm:inset-x-20">
                <Image src={shown[viewer].url} alt={alt(shown[viewer])} fill sizes="100vw" className="object-contain" />
              </motion.div>
              <button type="button" className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:grid" onClick={() => step(-1)} aria-label={t.gallery.prev}>
                <Icon name="arrowLeft" />
              </button>
              <button type="button" className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:grid" onClick={() => step(1)} aria-label={t.gallery.next}>
                <Icon name="arrow" />
              </button>
            </div>
            <p className="mx-auto max-w-2xl px-6 pt-3 text-center text-sm text-cream-100/80">{alt(shown[viewer])}</p>
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-4 [&>:first-child]:ml-auto [&>:last-child]:mr-auto">
              {shown.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setViewer(i)}
                  aria-label={`${pad(i + 1)} — ${alt(img)}`}
                  aria-current={i === viewer}
                  className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl transition ${i === viewer ? 'ring-2 ring-blush-200' : 'opacity-50 hover:opacity-90'}`}
                >
                  <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
