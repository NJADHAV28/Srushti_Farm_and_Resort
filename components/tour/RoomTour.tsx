'use client';
import Image from 'next/image';
import Link from 'next/link';
import type { Room } from '@/lib/types';
import { localize } from '@/lib/i18n';
import { Icon } from '@/components/ui/Icon';
import { useLang, useLocalePath, useT } from '@/components/i18n/I18nProvider';

/** "The spaces": a simple grid of every room / pavilion with its photo, description and amenities. */
export function RoomTour({ rooms }: { rooms: Room[] }) {
  const t = useT();
  const lang = useLang();
  const lp = useLocalePath();

  return (
    <section id="tour" className="section border-t border-ink/10" aria-labelledby="tour-title">
      <div className="container-x">
        <div className="max-w-2xl">
          <p className="eyebrow">{t.tour.eyebrow}</p>
          <h2 id="tour-title" className="h-display mt-3 text-4xl sm:text-5xl">{t.tour.title}</h2>
          <p className="mt-4 text-base leading-relaxed text-muted">{t.tour.introSwipe}</p>
        </div>

        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((r) => {
            const name = localize(r, 'name', lang);
            return (
              <li key={r.id} className="flex flex-col overflow-hidden rounded-lg border border-ink/10 bg-surface">
                <div className="relative aspect-[4/3] bg-paper">
                  <Image src={r.imageUrl} alt={r.imageAlt} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px" className="object-cover" />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-semibold text-accent">{localize(r, 'tagline', lang)}</p>
                  <h3 className="mt-1 font-serif text-2xl">{name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{localize(r, 'description', lang)}</p>
                  <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink/80" aria-label={t.nav.amenities}>
                    {r.amenities.map((a) => (
                      <li key={a} className="inline-flex items-center gap-1.5">
                        <Icon name={a} className="h-3.5 w-3.5 text-accent" /> {t.tour.amenities[a] ?? a}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`${lp('/book')}?room=${encodeURIComponent(name)}`}
                    className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-accent hover:underline"
                  >
                    {t.tour.bookThis} <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
