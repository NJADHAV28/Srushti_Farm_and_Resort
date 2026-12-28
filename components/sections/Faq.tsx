import type { Policies } from '@/lib/types';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { getDictionary, type Locale } from '@/lib/i18n';

/** <details> opens and closes without any JavaScript. */
function Item({ q, children, defaultOpen = false }: { q: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details className="group border-b border-ink/10" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center gap-5 py-6 text-left [&::-webkit-details-marker]:hidden">
        <h3 className="flex-1 font-serif text-xl sm:text-2xl">{q}</h3>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/15 transition-all duration-300 group-open:rotate-45 group-open:border-ink group-open:bg-ink group-open:text-bg group-hover:border-ink">
          <Icon name="plus" className="h-4 w-4" />
        </span>
      </summary>
      <div className="animate-fade-in pb-6 pl-10 pr-14 text-[15px] leading-relaxed text-muted">{children}</div>
    </details>
  );
}

export function Faq({ policies, lang }: { policies: Policies; lang: Locale }) {
  const t = getDictionary(lang);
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
