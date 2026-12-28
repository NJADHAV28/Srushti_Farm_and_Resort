import type { Metadata } from 'next';
import { Mukta, Tiro_Devanagari_Marathi } from 'next/font/google';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getSiteContent } from '@/server/data';
import { SITE } from '@/lib/content';
import { getDictionary, isLocale, LOCALES, localePath, type Locale } from '@/lib/i18n';
import { siteUrl as siteUrlFromEnv } from '@/lib/placeholder';
import { EnglishProvider } from '@/components/i18n/EnglishProvider';
import { MarathiProvider } from '@/components/i18n/MarathiProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { SmoothScroll } from '@/components/layout/SmoothScroll';
import { ScrollProgress, WhatsAppFab } from '@/components/layout/Effects';
import { CookieBanner } from '@/components/legal/CookieBanner';

// Marathi pages only: English pages used to download these just to draw the ₹ sign.
const displayMr = Tiro_Devanagari_Marathi({ subsets: ['devanagari'], weight: '400', variable: '--font-display-mr', display: 'swap', preload: false });
const bodyMr = Mukta({ subsets: ['devanagari'], weight: ['400', '600'], variable: '--font-body-mr', display: 'swap', preload: false });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return {
    title: { absolute: t.meta.title },
    description: t.meta.description,
    keywords: ['Srushti Farm', 'farmhouse Kolhapur', 'Hanbarwadi resort', 'farm stay Maharashtra', 'private pool villa Kolhapur', 'सृष्टी फार्म', 'कोल्हापूर फार्महाऊस'],
    alternates: { canonical: localePath(lang, '/'), languages: { en: '/', mr: '/mr', 'x-default': '/' } },
    openGraph: {
      type: 'website',
      locale: lang === 'mr' ? 'mr_IN' : 'en_IN',
      alternateLocale: lang === 'mr' ? ['en_IN'] : ['mr_IN'],
      url: localePath(lang, '/'),
      siteName: SITE.name,
      title: t.meta.title,
      description: t.meta.description,
      images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Srushti Farm House entrance with laterite walls and flowering garden' }],
    },
    twitter: { card: 'summary_large_image', title: t.meta.title, description: t.meta.description, images: ['/og.jpg'] },
    robots: { index: true, follow: true },
  };
}

export default async function SiteLayout({ children, params }: Props) {
  const { lang: raw } = await params;
  if (!isLocale(raw)) notFound();
  const lang: Locale = raw;
  // Cloudflare build: render every page on request from the live database (see next.config.js).
  if (process.env.SFR_RENDER_ON_REQUEST === '1') await connection();
  const { settings } = await getSiteContent();
  const siteUrl = siteUrlFromEnv();
  const { contact, pricing } = settings;
  const t = getDictionary(lang);

  // LocalBusiness / Resort structured data for Google.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': ['Resort', 'LodgingBusiness'],
    name: SITE.name,
    alternateName: SITE.marathiName,
    description: t.meta.description,
    url: `${siteUrl}${localePath(lang, '/')}`,
    inLanguage: lang === 'mr' ? 'mr-IN' : 'en-IN',
    image: [`${siteUrl}/og.jpg`, `${siteUrl}/media/photos/pool/swimming-pool.webp`],
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${SITE.address.plusCode}, ${SITE.address.street}`,
      addressLocality: SITE.address.locality,
      addressRegion: SITE.address.region,
      postalCode: SITE.address.postalCode,
      addressCountry: SITE.address.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: SITE.geo.lat, longitude: SITE.geo.lng },
    hasMap: SITE.directions,
    ...(contact.phone ? { telephone: contact.phone } : {}),
    ...(contact.email ? { email: contact.email } : {}),
    ...(contact.instagram ? { sameAs: [contact.instagram] } : {}),
    priceRange: `₹${pricing.perPersonRate}–₹${pricing.groupPrice}+`,
    checkinTime: settings.policies.checkIn,
    checkoutTime: settings.policies.checkOut,
    amenityFeature: ['Swimming pool', 'Kids pool', 'Garden', 'Free parking', 'Wi-Fi', 'Bonfire', 'Party hall'].map((n) => ({
      '@type': 'LocationFeatureSpecification', name: n, value: true,
    })),
    makesOffer: { '@type': 'Offer', name: 'Group package (up to 10 guests)', price: pricing.groupPrice, priceCurrency: 'INR', unitText: 'per night' },
  };

  const Provider = lang === 'mr' ? MarathiProvider : EnglishProvider;

  return (
    <Provider>
      <div lang={lang} className={lang === 'mr' ? `${displayMr.variable} ${bodyMr.variable} font-sans` : undefined}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
        <SmoothScroll />
        <ScrollProgress />
        <Navbar contact={contact} />
        <main id="main">{children}</main>
        <Footer contact={contact} lang={lang} />
        <WhatsAppFab number={contact.whatsapp} lang={lang} />
        <CookieBanner />
      </div>
    </Provider>
  );
}
