'use client';
import { useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MENU_CATEGORIES } from '@/lib/content';
import { formatINR } from '@/lib/pricing';
import type { MenuItem } from '@/lib/types';
import { Reveal } from '@/components/ui/Reveal';
import { useLang, useT } from '@/components/i18n/I18nProvider';
import { localize } from '@/lib/i18n';

type Diet = 'all' | 'veg' | 'nonveg';

function DietMark({ veg }: { veg: boolean }) {
  const t = useT();
  // Indian FSSAI-style veg / non-veg symbol
  return (
    <span className={`inline-grid h-3.5 w-3.5 shrink-0 place-items-center border ${veg ? 'border-green-700' : 'border-red-700'}`} title={veg ? t.menu.veg : t.menu.nonveg}>
      <span className={`h-1.5 w-1.5 rounded-full ${veg ? 'bg-green-700' : 'bg-red-700'}`} />
      <span className="sr-only">{veg ? t.menu.veg : t.menu.nonveg}</span>
    </span>
  );
}

/** A two-page "menu card" book. Choosing a chapter turns the right-hand page in 3D. */
export function MenuBook({ items }: { items: MenuItem[] }) {
  const reduce = useReducedMotion();
  const t = useT();
  const lang = useLang();
  const cats = MENU_CATEGORIES.filter((c) => items.some((i) => i.category === c.id));
  const [cat, setCat] = useState<string>(cats[0]?.id ?? 'starters');
  const [dir, setDir] = useState(1);
  const [diet, setDiet] = useState<Diet>('all');

  const list = useMemo(
    () => items.filter((i) => i.category === cat && (diet === 'all' || (diet === 'veg' ? i.isVeg : !i.isVeg))),
    [items, cat, diet],
  );
  const choose = (id: string) => {
    setDir(cats.findIndex((c) => c.id === id) > cats.findIndex((c) => c.id === cat) ? 1 : -1);
    setCat(id);
  };
  const label = t.menu.cats[cat] ?? '';

  if (!items.length) return null;

  return (
    <section id="menu" className="section" aria-labelledby="menu-title">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <p className="eyebrow">{t.menu.eyebrow}</p>
            <h2 id="menu-title" className="h-display mt-3 text-4xl sm:text-5xl">{t.menu.title}</h2>
            <p className="mt-5 max-w-xl text-muted">{t.menu.intro}</p>
          </Reveal>
          <div className="flex gap-1 rounded-full border border-ink/10 p-1 text-sm" role="radiogroup" aria-label={t.menu.dietFilter}>
            {(['all', 'veg', 'nonveg'] as Diet[]).map((d) => (
              <button key={d} type="button" role="radio" aria-checked={diet === d} onClick={() => setDiet(d)} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 transition ${diet === d ? 'bg-ink text-bg' : ''}`}>
                {d !== 'all' && <DietMark veg={d === 'veg'} />}
                {t.menu.diet[d]}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 [perspective:2200px]">
          <div className="relative grid overflow-hidden rounded-4xl shadow-[0_40px_80px_-40px_rgba(0,0,0,.5)] md:grid-cols-[minmax(240px,0.8fr)_1.6fr]">
            {/* Left page: chapters */}
            <nav aria-label={t.menu.categories} className="relative bg-wine-900 p-6 text-cream-50 sm:p-10">
              <p className="font-serif text-sm italic text-blush-300">{t.menu.kitchen}</p>
              <p className="mt-1 font-serif text-5xl">{t.menu.menuWord}</p>
              <ul className="mt-6 flex gap-2 overflow-x-auto pb-1 md:mt-10 md:flex-col md:gap-1 md:overflow-visible">
                {cats.map((c) => (
                  <li key={c.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => choose(c.id)}
                      aria-current={cat === c.id}
                      className={`group flex w-full items-center gap-3 rounded-full px-4 py-2 text-left transition md:rounded-xl md:px-3 md:py-3 ${cat === c.id ? 'bg-cream-50 text-wine-950' : 'bg-white/5 hover:bg-white/10 md:bg-transparent'}`}
                    >
                      <span className="font-serif text-lg md:text-2xl">{t.menu.cats[c.id]}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-10 bg-gradient-to-l from-black/30 to-transparent md:block" aria-hidden />
            </nav>

            {/* Right page: turns in 3D */}
            <div className="relative min-h-[460px] bg-cream-50 text-charcoal-900 dark:bg-[#ffe5de]">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div
                  key={`${cat}-${diet}`}
                  custom={dir}
                  className="book-page absolute inset-0 origin-left overflow-y-auto p-6 sm:p-10"
                  initial={reduce ? { opacity: 0 } : { rotateY: dir > 0 ? 75 : -75, opacity: 0, x: dir > 0 ? 40 : -40 }}
                  animate={reduce ? { opacity: 1 } : { rotateY: 0, opacity: 1, x: 0 }}
                  exit={reduce ? { opacity: 0 } : { rotateY: dir > 0 ? -60 : 60, opacity: 0, x: dir > 0 ? -30 : 30 }}
                  transition={{ duration: 0.6, ease: [0.65, 0, 0.35, 1] }}
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div className="flex items-baseline justify-between border-b border-charcoal-900/15 pb-4">
                    <h3 className="font-serif text-4xl">{label}</h3>
                    <span className="text-xs uppercase tracking-widest2 text-charcoal-900/50">{t.menu.prices}</span>
                  </div>
                  {list.length ? (
                    <ul className="mt-4 divide-y divide-charcoal-900/10">
                      {list.map((m) => (
                        <li key={m.id} className="flex gap-4 py-4">
                          {m.imageUrl && (
                            <Image src={m.imageUrl} alt={localize(m, 'name', lang)} width={72} height={72} className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-end gap-2">
                              <DietMark veg={m.isVeg} />
                              <span className="font-serif text-xl leading-tight">{localize(m, 'name', lang)}</span>
                              <span className="leader mb-1.5 h-2 flex-1" aria-hidden />
                              <span className="font-serif text-xl">{formatINR(m.price)}</span>
                            </div>
                            {m.description && <p className="mt-1 pl-5 text-sm text-charcoal-900/60">{localize(m, 'description', lang)}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-10 text-center text-charcoal-900/60">{t.menu.none(diet === 'veg')}</p>
                  )}
                  <p className="mt-6 text-xs text-charcoal-900/50">{t.menu.note}</p>
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-black/15 to-transparent" aria-hidden />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
