import { notFound } from 'next/navigation';
import { getSiteContent } from '@/server/data';
import { isLocale, localize } from '@/lib/i18n';
import { Hero } from '@/components/sections/Hero';
import { Story } from '@/components/sections/Story';
import { RoomTour } from '@/components/tour/RoomTour';
import { Amenities } from '@/components/sections/Amenities';
import { Gallery } from '@/components/sections/Gallery';
import { Pricing } from '@/components/sections/Pricing';
import { MenuBook } from '@/components/sections/MenuBook';
import { BookingCta } from '@/components/sections/BookingCta';
import { Testimonials } from '@/components/sections/Testimonials';
import { Faq } from '@/components/sections/Faq';
import { Location } from '@/components/sections/Location';

export const revalidate = 300;
// Only /en (served at "/") and /mr exist; anything else is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return [{ lang: 'en' }, { lang: 'mr' }];
}

export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { settings, rooms, menu, gallery, testimonials } = await getSiteContent();

  const pick = (cat: string, skip = 0) => {
    const g = gallery.filter((x) => x.category === cat)[skip];
    return g ? { url: g.url, alt: localize(g, 'alt', lang), width: g.width, height: g.height } : undefined;
  };
  // Hero: the farmhouse entrance with the Srushti sign (falls back to the pool if it was removed).
  const heroImage = pick('exterior') ?? pick('pool') ?? null;
  const storyImages = [pick('dining'), pick('pool'), pick('lawn')].filter(Boolean) as { url: string; alt: string }[];

  return (
    <>
      <Hero image={heroImage} lang={lang} />
      <Story images={storyImages} lang={lang} />
      <RoomTour rooms={rooms} lang={lang} />
      <Amenities poolImage={pick('pool')} lang={lang} />
      <Gallery images={gallery} />
      <Pricing pricing={settings.pricing} />
      <MenuBook items={menu} />
      <BookingCta pricing={settings.pricing} image={pick('lawn')} lang={lang} />
      <Testimonials items={testimonials} lang={lang} />
      <Faq policies={settings.policies} lang={lang} />
      <Location contact={settings.contact} />
    </>
  );
}
