'use client';
import Image from 'next/image';
import { useT } from '@/components/i18n/I18nProvider';
import manifest from '@/lib/media-manifest.json';

type Props = { image: { url: string; alt: string } | null };

const blur = (url: string) => (manifest as Record<string, { blurDataURL: string }>)[url]?.blurDataURL;

/** Small leaf ornament between the two divider lines. */
function Leaf() {
  return (
    <svg viewBox="0 0 32 20" className="h-5 w-8 shrink-0 text-blush-400" fill="currentColor" aria-hidden>
      <path d="M16 19C14 13 9 10 2 10c3 5 8 8 14 9Z" />
      <path d="M16 19c2-6 7-9 14-9-3 5-8 8-14 9Z" />
      <path d="M16 18c-2-6-1-11 0-16 1 5 2 10 0 16Z" />
    </svg>
  );
}

/** Homepage hero: the farmhouse photo with SRUSHTI · FARM & RESORT · Stay • Relax • Enjoy. */
export function Hero({ image }: Props) {
  const t = useT();

  return (
    <section
      className="relative h-[calc(100svh-120px)] min-h-[520px] w-full overflow-hidden bg-wine-950 xl:h-[calc(100svh-162px)] xl:min-h-[620px]"
      aria-label="Srushti Farm & Resort"
    >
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
          className="object-cover object-[50%_78%] [filter:sepia(.22)_saturate(1.4)_brightness(1.14)_contrast(1.02)]"
        />
      )}
      {/* warm shade on the left so the lettering stays readable */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#2a1606]/65 via-[#2a1606]/25 to-transparent to-55%" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#f2b46b]/25 via-transparent to-transparent mix-blend-soft-light" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#2a1606]/40 via-transparent to-transparent" />

      {/* curved edge under the cream header */}
      <svg className="absolute inset-x-0 top-0 h-6 w-full text-cream-100 dark:text-wine-950 xl:h-8" viewBox="0 0 1440 32" preserveAspectRatio="none" fill="currentColor" aria-hidden>
        <path d="M0 0h1440v6c-240 22-470 10-720 14S240 34 0 10Z" />
      </svg>

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1600px] items-center px-6 pb-24 pt-6 sm:px-10 xl:px-[88px]">
        <div className="text-center text-[#f6ead6] [text-shadow:0_2px_18px_rgba(30,15,3,.55)]">
          <h1>
            <span className="block font-caps text-[3.6rem] font-semibold leading-none tracking-[0.02em] sm:text-7xl xl:text-[6.6rem] 2xl:text-[7.6rem]">{t.hero.brandA.toUpperCase()}</span>
            <span className="mt-4 block font-caps text-xl font-semibold tracking-[0.3em] sm:text-3xl xl:text-[2.6rem] 2xl:text-[3rem]">{t.hero.brandB.toUpperCase()}</span>
          </h1>
          <div className="mx-auto mt-6 flex max-w-[24rem] items-center gap-3 2xl:max-w-[26rem]" aria-hidden>
            <span className="h-px flex-1 bg-[#f6ead6]/70" />
            <Leaf />
            <span className="h-px flex-1 bg-[#f6ead6]/70" />
          </div>
          <p className="mt-4 font-script text-3xl italic sm:text-4xl xl:text-[2.75rem]">
            {t.hero.tagline.map((w, i) => (
              <span key={w}>
                {i > 0 && <span className="mx-3 align-middle text-3xl not-italic leading-none sm:mx-4">•</span>}
                {w}
              </span>
            ))}
          </p>
          <p className="sr-only">{t.hero.sub}</p>
        </div>
      </div>

      {/* brown + cream waves into the next section */}
      <svg className="absolute inset-x-0 bottom-0 h-14 w-full sm:h-20" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden>
        <path d="M0 44C260 6 520 4 760 30s470 40 680 4v46H0Z" className="fill-wine-700" />
        <path d="M0 58C280 26 540 24 780 46s460 34 660 6v28H0Z" className="fill-bg" />
      </svg>

      <a
        href="#story"
        aria-label={t.hero.scroll}
        className="absolute bottom-5 left-1/2 z-10 grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full border-2 border-[#f6ead6]/80 bg-wine-800/70 text-[#f6ead6] backdrop-blur-sm transition hover:bg-wine-700 sm:bottom-7"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </a>
    </section>
  );
}
