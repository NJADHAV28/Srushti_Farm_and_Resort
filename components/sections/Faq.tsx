'use client';
import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Policies } from '@/lib/types';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { useLang, useT } from '@/components/i18n/I18nProvider';

function Item({ q, children, defaultOpen = false }: { q: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="border-b border-ink/10">
      <h3>
        <button type="button" className="group flex w-full items-center gap-5 py-6 text-left" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          <span className="flex-1 font-serif text-xl sm:text-2xl">{q}</span>
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-all duration-300 ${open ? 'rotate-45 border-ink bg-ink text-bg' : 'border-ink/15 group-hover:border-ink'}`}>
            <Icon name="plus" className="h-4 w-4" />
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={id} role="region" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            <div className="pb-6 pl-10 pr-14 text-[15px] leading-relaxed text-muted">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Faq({ policies }: { policies: Policies }) {
  const t = useT();
  const lang = useLang();
  const f = t.faq;
  const rules = lang === 'mr' && policies.rulesMr?.length ? policies.rulesMr : policies.rules;
  const cancellation = lang === 'mr' && policies.cancellationMr ? policies.cancellationMr : policies.cancellation;

  return (
    <section id="faq" className="section" aria-labelledby="faq-title">
      <div className="container-x grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <p className="eyebrow">{f.eyebrow}</p>
            <h2 id="faq-title" className="h-display mt-3 text-4xl sm:text-5xl">{f.title}</h2>
          </Reveal>
          <dl className="mt-10 grid grid-cols-2 gap-3">
            <div className="rounded-4xl bg-blush-200 p-6 text-wine-950 dark:bg-wine-800 dark:text-cream-50">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-70"><Icon name="clock" className="h-4 w-4" /> {f.checkIn}</dt>
              <dd className="mt-3 font-serif text-4xl">{policies.checkIn}</dd>
            </div>
            <div className="rounded-4xl bg-wine-900 p-6 text-cream-50">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-70"><Icon name="clock" className="h-4 w-4" /> {f.checkOut}</dt>
              <dd className="mt-3 font-serif text-4xl">{policies.checkOut}</dd>
            </div>
          </dl>
        </div>
        <div className="border-t border-ink/10">
          <Item q={f.rules} defaultOpen>
            <ul className="list-disc space-y-1.5 pl-5">
              {rules.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </Item>
          <Item q={f.cancellation}>{cancellation}</Item>
          {f.items.map(([q, a]) => (
            <Item key={q} q={q}>{a}</Item>
          ))}
        </div>
      </div>
    </section>
  );
}
