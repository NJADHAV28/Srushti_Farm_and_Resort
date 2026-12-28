import Image from 'next/image';
import { getDictionary, type Locale } from '@/lib/i18n';
import manifest from '@/lib/media-manifest.json';

type Props = { image: { url: string; alt: string; width?: number | null; height?: number | null } | null; lang: Locale };

const WARM = '[filter:sepia(.22)_saturate(1.4)_brightness(1.14)_contrast(1.02)]';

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
export function Hero({ image, lang }: Props) {
  const t = getDictionary(lang);

  return (
    <section
      className="relative aspect-[3/4] w-full overflow-hidden bg-wine-950 md:aspect-auto md:h-[60svh] md:min-h-[420px] lg:h-[calc(100svh-120px)] lg:min-h-[480px] xl:h-[calc(100svh-162px)] xl:min-h-[500px]"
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
          className="object-cover max-md:hidden md:object-[62%_70%] md:[filter:sepia(.22)_saturate(1.4)_brightness(1.14)_contrast(1.02)] lg:object-[50%_78%]"
        />
      )}
      {/* phones: a tiny blurred copy (already in the page, a few hundred bytes) fills the space above the photo */}
      {image && blur(image.url) && (
        <div className="absolute inset-0 scale-110 bg-cover bg-[50%_20%] [filter:blur(12px)_sepia(.3)_saturate(1.6)_brightness(1.3)] md:hidden" style={{ backgroundImage: `url(${blur(image.url)})` }} aria-hidden />
      )}
      {/* phones: the whole photo, full width, never cropped — fades into the blurred copy at the top */}
      {image && (
        <Image
          src={image.url}
          alt=""
          width={image.width || 1280}
          height={image.height || 963}
          priority
          sizes="100vw"
          quality={80}
          aria-hidden
          className={`absolute inset-x-0 bottom-6 h-auto w-full [mask-image:linear-gradient(to_bottom,transparent,black_30%)] md:hidden ${WARM}`}
        />
      )}
      {/* warm shade on the left so the lettering stays readable */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_30%,rgba(42,22,6,.55),rgba(42,22,6,.08)_60%,transparent)] md:bg-[#2a1606]/35 md:bg-none lg:bg-transparent lg:bg-gradient-to-r lg:from-[#2a1606]/65 lg:via-[#2a1606]/25 lg:to-transparent lg:to-55%" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#f2b46b]/25 via-transparent to-transparent mix-blend-soft-light" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#2a1606]/40 via-transparent to-transparent" />

      {/* curved edge under the cream header */}
      <svg className="absolute inset-x-0 top-0 h-3 w-full text-cream-100 dark:text-wine-950 sm:h-5 xl:h-8" viewBox="0 0 1440 32" preserveAspectRatio="none" fill="currentColor" aria-hidden>
        <path d="M0 0h1440v6c-240 22-470 10-720 14S240 34 0 10Z" />
      </svg>

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1600px] items-start justify-start px-5 pt-[13%] md:items-center md:justify-center md:px-10 md:pb-16 md:pt-3 lg:justify-start lg:pb-24 lg:pt-6 xl:px-[88px]">
        <div className="text-center text-[#f6ead6] [text-shadow:0_2px_18px_rgba(30,15,3,.55)]">
          <h1>
            <span className="block font-caps text-[2.6rem] font-semibold leading-none tracking-[0.02em] sm:text-6xl lg:text-[5.4rem] xl:text-[6.6rem] 2xl:text-[7.6rem]">{t.hero.brandA.toUpperCase()}</span>
            <span className="mt-2 block font-caps text-sm font-semibold tracking-[0.3em] sm:mt-3 sm:text-2xl lg:mt-4 lg:text-[2.2rem] xl:text-[2.6rem] 2xl:text-[3rem]">{t.hero.brandB.toUpperCase()}</span>
          </h1>
          <div className="mx-auto mt-3 flex max-w-[13rem] items-center gap-2 sm:mt-5 sm:max-w-[20rem] sm:gap-3 lg:mt-6 lg:max-w-[24rem] 2xl:max-w-[26rem]" aria-hidden>
            <span className="h-px flex-1 bg-[#f6ead6]/70" />
            <Leaf />
            <span className="h-px flex-1 bg-[#f6ead6]/70" />
          </div>
          <p className="mt-2 font-script text-xl italic sm:mt-4 sm:text-3xl lg:text-4xl xl:text-[2.75rem]">
            {t.hero.tagline.map((w, i) => (
              <span key={w}>
                {i > 0 && <span className="mx-2 align-middle text-xl not-italic leading-none sm:mx-3 sm:text-3xl lg:mx-4">•</span>}
                {w}
              </span>
            ))}
          </p>
          <p className="sr-only">{t.hero.sub}</p>
        </div>
      </div>

      {/* brown + cream waves into the next section */}
      <svg className="absolute inset-x-0 bottom-0 h-8 w-full sm:h-14 lg:h-20" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden>
        <path d="M0 44C260 6 520 4 760 30s470 40 680 4v46H0Z" className="fill-wine-700" />
        <path d="M0 58C280 26 540 24 780 46s460 34 660 6v28H0Z" className="fill-bg" />
      </svg>

      <a
        href="#story"
        aria-label={t.hero.scroll}
        className="absolute bottom-1.5 left-1/2 z-10 grid h-9 w-9 -translate-x-1/2 place-items-center rounded-full border-2 border-[#f6ead6]/80 bg-wine-800/70 text-[#f6ead6] backdrop-blur-sm transition hover:bg-wine-700 sm:bottom-4 sm:h-11 sm:w-11 lg:bottom-7 lg:h-12 lg:w-12"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </a>
    </section>
  );
}
