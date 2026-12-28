import type { Testimonial } from '@/lib/types';
import { getDictionary, localePath, localize, type Locale } from '@/lib/i18n';
import { formatDate } from '@/lib/dates';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';

/** Published guest reviews, or just the invitation to write one while there are none. */
export function Testimonials({ items, lang }: { items: Testimonial[]; lang: Locale }) {
  const t = getDictionary(lang).reviews;
  return (
    <section id="reviews" className="section" aria-labelledby="reviews-title">
      <div className="container-x">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">{t.eyebrow}</p>
            <h2 id="reviews-title" className="h-display mt-3 text-4xl sm:text-5xl">{items.length ? t.title : t.inviteTitle}</h2>
            <p className="mt-4 text-muted">{t.inviteText}</p>
          </div>
          <a href={localePath(lang, '/review')} className="btn-primary shrink-0">{t.write}</a>
        </div>
        {items.length > 0 && <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((r, i) => (
            <Reveal as="li" key={r.id} delay={i * 0.05} className={`flex flex-col rounded-4xl p-7 ${i % 3 === 1 ? 'bg-wine-900 text-cream-50' : 'bg-surface shadow-soft'}`}>
              <div className="flex gap-0.5 text-coral-400" role="img" aria-label={t.stars(r.rating)}>
                {Array.from({ length: 5 }, (_, s) => (
                  <Icon key={s} name="star" className={`h-4 w-4 ${s < r.rating ? 'fill-current' : 'opacity-30'}`} />
                ))}
              </div>
              <blockquote className="mt-5 flex-1 font-serif text-2xl leading-snug">“{localize(r, 'body', lang)}”</blockquote>
              <p className="mt-6 text-sm font-semibold">{r.guestName}</p>
              <p className="text-xs opacity-80">
                {[r.location, r.stayDate && `${t.stayed} ${formatDate(r.stayDate, { month: 'long', year: 'numeric' }, lang)}`].filter(Boolean).join(' · ')}
              </p>
            </Reveal>
          ))}
        </ul>}
      </div>
    </section>
  );
}
