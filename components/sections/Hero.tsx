'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { useLocalePath, useT } from '@/components/i18n/I18nProvider';
import manifest from '@/lib/media-manifest.json';

type Props = { image: { url: string; alt: string } | null };

const blur = (url: string) => (manifest as Record<string, { blurDataURL: string }>)[url]?.blurDataURL;

/** Full-screen photo of the farmhouse with the name, a short line and the booking button. */
export function Hero({ image }: Props) {
  const t = useT();
  const lp = useLocalePath();

  return (
    <section className="relative h-[100svh] min-h-[560px] w-full overflow-hidden bg-wine-950 text-cream-50" aria-label="Srushti Farm & Resort">
      {image && (
        <Image
          src={image.url}
          alt={image.alt}
          fill
          priority
          sizes="100vw"
          quality={80}
          placeholder={blur(image.url) ? 'blur' : 'empty'}
          blurDataURL={blur(image.url)}
          className="object-cover object-[50%_60%]"
        />
      )}
      {/* darken the bottom so the text stays readable on any photo */}
      <div className="absolute inset-0 bg-gradient-to-t from-wine-950/85 via-wine-950/25 to-wine-950/35" />

      <div className="container-x relative z-10 flex h-full flex-col justify-end pb-12 pt-28 sm:pb-16">
        <p className="text-sm font-medium text-blush-200">{t.hero.eyebrow}</p>
        <h1 className="mt-3 max-w-4xl font-serif text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
          {t.hero.titleA}
        </h1>
        <p className="mt-3 text-xl text-cream-100 sm:text-2xl">{t.hero.titleB}</p>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-cream-100/90">{t.hero.sub}</p>

        <p className="mt-4 text-sm text-blush-200">
          {t.hero.badgePrice} · {t.hero.badgeGuests} · {t.hero.badgeRating}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link href={lp('/book')} className="btn-clay group !px-7 !py-3.5 text-base">
            {t.hero.ctaBook}
            <span className="btn-dot"><Icon name="arrow" className="h-4 w-4" /></span>
          </Link>
          <a href="#tour" className="btn-ghost !py-3.5">{t.hero.ctaExplore}</a>
        </div>
      </div>
    </section>
  );
}
