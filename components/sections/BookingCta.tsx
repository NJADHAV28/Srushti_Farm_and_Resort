import Link from 'next/link';
import Image from 'next/image';
import { formatINR, type PricingConfig } from '@/lib/pricing';
import { getDictionary, localePath, type Locale } from '@/lib/i18n';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { Magnetic } from '@/components/ui/Magnetic';

/** The only booking element on the homepage — opens the full booking page (/book). */
export function BookingCta({ pricing, image, lang }: { pricing: PricingConfig; image?: { url: string; alt: string }; lang: Locale }) {
  const t = getDictionary(lang);
  const b = t.booking;
  return (
    <section id="booking" aria-labelledby="booking-cta-title">
      <div className="relative overflow-hidden bg-wine-900 text-cream-50">
        {image && (
          <Image src={image.url} alt="" fill sizes="100vw" className="object-cover opacity-30" aria-hidden />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-wine-950 via-wine-950/80 to-wine-950/30" />
        <div className="container-x relative grid items-center gap-10 py-20 sm:py-28 lg:grid-cols-[1.2fr_1fr]">
          <Reveal>
            <p className="eyebrow !text-blush-300">{b.eyebrow}</p>
            <h2 id="booking-cta-title" className="h-display mt-3 text-4xl sm:text-5xl">
              {b.ctaTitle}
            </h2>
            <p className="mt-6 max-w-xl text-lg text-cream-100/80">{b.ctaText}</p>
          </Reveal>
          <Reveal delay={0.1} className="lg:justify-self-end">
            <ul className="space-y-3">
              {b.ctaPoints(formatINR(pricing.advanceAmount)).map((p) => (
                <li key={p} className="flex items-center gap-3 text-sm">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-blush-300 text-wine-950"><Icon name="check" className="h-4 w-4" strokeWidth={2.4} /></span>
                  {p}
                </li>
              ))}
            </ul>
            <Magnetic className="mt-8">
              <Link href={localePath(lang, '/book')} className="btn-cream group !px-8 !py-4 text-base">
                {b.ctaButton}
                <span className="btn-dot !bg-wine-900 !text-cream-50"><Icon name="arrow" className="h-3.5 w-3.5" /></span>
              </Link>
            </Magnetic>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
