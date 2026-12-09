import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSiteContent } from '@/server/data';
import { getDictionary, isLocale, localePath } from '@/lib/i18n';
import { isValidISODate } from '@/lib/dates';
import { Booking } from '@/components/booking/Booking';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return {
    title: { absolute: `${t.booking.title} · Srushti Farm & Resort` },
    description: t.meta.description,
    alternates: { canonical: localePath(lang, '/book'), languages: { en: '/book', mr: '/mr/book' } },
  };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/**
 * Direct booking page — the link the admin shares with customers.
 * Optional prefill: /book?in=YYYY-MM-DD&out=YYYY-MM-DD&guests=12&room=Garden-View%20Bedroom
 */
export default async function BookPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const { settings } = await getSiteContent();

  const checkIn = one(sp.in);
  const checkOut = one(sp.out);
  const guests = Number.parseInt(one(sp.guests), 10);
  const initial = {
    checkIn: isValidISODate(checkIn) ? checkIn : null,
    checkOut: isValidISODate(checkOut) && isValidISODate(checkIn) && checkOut > checkIn ? checkOut : null,
    guests: Number.isFinite(guests) && guests > 0 ? Math.min(guests, settings.pricing.maxGuests) : null,
    room: one(sp.room).slice(0, 80) || null,
  };

  return (
    <div className="pt-20">
      <Booking
        pricing={settings.pricing}
        addons={settings.addons.filter((a) => a.active)}
        policies={settings.policies}
        initial={initial}
        standalone
      />
    </div>
  );
}
