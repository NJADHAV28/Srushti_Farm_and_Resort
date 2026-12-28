import Image from 'next/image';
import { getDictionary, type Locale } from '@/lib/i18n';
import manifest from '@/lib/media-manifest.json';

const blur = (url: string) => (manifest as Record<string, { blurDataURL: string }>)[url]?.blurDataURL;

/** About the farm: text + key facts on the left, two photos on the right. */
export function Story({ images, lang }: { images: { url: string; alt: string }[]; lang: Locale }) {
  const t = getDictionary(lang);
  const [a, b] = images;
  return (
    <section id="story" className="section" aria-labelledby="story-title">
      <div className="container-x grid items-start gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow">{t.story.eyebrow}</p>
          <h2 id="story-title" className="h-display mt-3 text-4xl sm:text-5xl">{t.story.title}</h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{t.story.body}</p>
          <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-ink/10 pt-8 sm:grid-cols-4">
            {t.story.stats.map((s) => (
              <div key={s.label}>
                <dt className="text-sm text-muted">{s.label}</dt>
                <dd className="mt-1 font-serif text-3xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {a && (
            <div className="relative col-span-2 aspect-[4/3] overflow-hidden rounded-lg">
              <Image src={a.url} alt={a.alt} fill sizes="(max-width: 1024px) 90vw, 40vw" placeholder={blur(a.url) ? 'blur' : 'empty'} blurDataURL={blur(a.url)} className="object-cover" />
            </div>
          )}
          {b && (
            <div className="relative col-span-2 aspect-[16/9] overflow-hidden rounded-lg">
              <Image src={b.url} alt={b.alt} fill sizes="(max-width: 1024px) 90vw, 40vw" className="object-cover" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
