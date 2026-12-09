import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { z } from 'zod';
import { getBooking } from '@/server/bookings';
import { loadSettings } from '@/server/data';
import { hasDb } from '@/server/db';
import { formatDate } from '@/lib/dates';
import { formatINR } from '@/lib/pricing';
import { whatsappLink } from '@/server/email';
import { SITE } from '@/lib/content';
import { getDictionary, isLocale, localePath } from '@/lib/i18n';
import { Icon, WhatsAppGlyph } from '@/components/ui/Icon';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return { title: isLocale(lang) ? getDictionary(lang).confirm.title : 'Booking', robots: { index: false, follow: false } };
}

const TONE: Record<string, string> = {
  paid: 'bg-wine-900 text-cream-50',
  confirmed: 'bg-wine-900 text-cream-50',
  pending_verification: 'bg-blush-200 text-wine-950',
  pending_payment: 'bg-peach-200 text-wine-950',
  expired: 'bg-ink/10',
  cancelled: 'bg-ink/10',
};

export default async function BookingPage({ params }: Props) {
  const { lang, id: rawId } = await params;
  if (!isLocale(lang)) notFound();
  const id = z.uuid().safeParse(rawId);
  if (!id.success || !hasDb()) notFound();
  const [b, settings] = await Promise.all([getBooking(id.data), loadSettings()]);
  if (!b) notFound();

  const t = getDictionary(lang).confirm;
  const [title, text] = t.status[b.status] ?? t.status.pending_payment;
  const long = { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' } as const;
  const wa = settings.contact.whatsapp
    ? whatsappLink(settings.contact.whatsapp, t.waText(b.bookingCode, formatDate(b.checkIn, undefined, lang), formatDate(b.checkOut, undefined, lang), b.guests))
    : null;
  const addonLabel = (id2: string, fallback: string) =>
    lang === 'mr' ? settings.addons.find((a) => a.id === id2)?.labelMr || fallback : fallback;
  const cancellation = lang === 'mr' && settings.policies.cancellationMr ? settings.policies.cancellationMr : settings.policies.cancellation;

  return (
    <section className="container-x min-h-[80vh] pb-24 pt-32">
      <div className="mx-auto max-w-2xl">
        <div className={`rounded-4xl p-8 sm:p-10 ${TONE[b.status] ?? TONE.pending_payment}`}>
          <p className="text-xs font-semibold uppercase tracking-widest2 opacity-70">{t.bookingId}</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-wider">{b.bookingCode}</p>
          <h1 className="h-display mt-6 text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-3 opacity-80">{text}</p>
        </div>
        <dl className="card mt-4 divide-y divide-ink/10 p-6 text-sm sm:p-8">
          {[
            [t.guest, b.name],
            [t.checkIn, `${formatDate(b.checkIn, long, lang)} · ${t.from} ${settings.policies.checkIn}`],
            [t.checkOut, `${formatDate(b.checkOut, long, lang)} · ${t.by} ${settings.policies.checkOut}`],
            [t.nights, String(b.nights)],
            [t.guests, String(b.guests)],
            ...b.addons.map((a) => [addonLabel(a.id, a.label), formatINR(a.amount)]),
            [t.total, formatINR(b.totalAmount)],
            [t.payment, b.paymentMethod ? b.paymentMethod.toUpperCase() + (b.upiUtr ? ` · UTR ${b.upiUtr}` : '') : '—'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-3">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn bg-[#25D366] text-white hover:brightness-110">
              <WhatsAppGlyph className="h-5 w-5" /> {t.share}
            </a>
          )}
          <a href={SITE.directions} target="_blank" rel="noopener noreferrer" className="btn-outline">
            <Icon name="pin" className="h-4 w-4" /> {t.directions}
          </a>
          <Link href={localePath(lang, '/')} className="btn-outline">{t.home}</Link>
        </div>
        <p className="mt-6 text-xs text-muted">{t.private} {cancellation}</p>
      </div>
    </section>
  );
}
