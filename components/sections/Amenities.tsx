'use client';
import Image from 'next/image';
import { Icon } from '@/components/ui/Icon';
import { useT } from '@/components/i18n/I18nProvider';

const ORDER = ['pool', 'kids', 'lawn', 'swing', 'dining', 'bonfire', 'music', 'games', 'wifi', 'parking'] as const;

/** What's included: a pool photo next to a plain two-column list of amenities. */
export function Amenities({ poolImage }: { poolImage?: { url: string; alt: string }; gardenImage?: { url: string; alt: string } }) {
  const t = useT();
  const item = (id: string) => t.amenities.items[id] ?? [id, ''];

  return (
    <section id="amenities" className="section bg-paper/60" aria-labelledby="amenities-title">
      <div className="container-x">
        <div className="max-w-2xl">
          <p className="eyebrow">{t.amenities.eyebrow}</p>
          <h2 id="amenities-title" className="h-display mt-3 text-4xl sm:text-5xl">{t.amenities.title}</h2>
          <p className="mt-4 text-muted">{t.amenities.intro}</p>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.15fr]">
          {poolImage && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg lg:aspect-auto lg:min-h-[420px]">
              <Image src={poolImage.url} alt={poolImage.alt} fill sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover" />
            </div>
          )}
          <ul className="grid content-start gap-x-8 gap-y-6 sm:grid-cols-2">
            {ORDER.map((id) => {
              const [label, text] = item(id);
              return (
                <li key={id} className="flex gap-3.5">
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-md bg-surface text-accent ring-1 ring-ink/10">
                    <Icon name={id} className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{label}</h3>
                    {text && <p className="mt-0.5 text-sm leading-relaxed text-muted">{text}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
