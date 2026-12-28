import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSiteContent } from '@/server/data';
import { SITE } from '@/lib/content';
import { getDictionary, isLocale, localePath } from '@/lib/i18n';
import { ReviewForm } from '@/components/reviews/ReviewForm';
import { Icon } from '@/components/ui/Icon';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang).reviews;
  return {
    title: { absolute: `${t.write} · ${SITE.name}` },
    description: t.pageIntro,
    alternates: { canonical: localePath(lang, '/review'), languages: { en: '/review', mr: '/mr/review' } },
  };
}

/** Guests review the farm on Google Maps or here. Both choices are always shown to everyone, whatever their rating. */
export default async function ReviewPage({ params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { settings } = await getSiteContent();
  const t = getDictionary(lang).reviews;
  const google = settings.reviews.googleUrl;

  return (
    <div className="container-x max-w-5xl py-10 sm:py-16">
      <h1 className="h-display text-4xl sm:text-5xl">{t.pageTitle}</h1>
      <p className="mt-3 max-w-xl text-muted">{t.pageIntro}</p>
      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[1fr_1.5fr]">
        <section className="card p-6" aria-labelledby="google-review">
          <h2 id="google-review" className="font-serif text-2xl">{t.googleTitle}</h2>
          <p className="mt-2 text-sm text-muted">{t.googleText}</p>
          <a href={google} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 w-full">
            <Icon name="pin" className="h-4 w-4" /> {t.googleButton}
          </a>
        </section>
        <section className="card p-6" aria-labelledby="site-review">
          <h2 id="site-review" className="font-serif text-2xl">{t.siteTitle}</h2>
          <p className="mt-2 text-sm text-muted">{t.siteText}</p>
          <ReviewForm googleUrl={google} />
        </section>
      </div>
    </div>
  );
}
