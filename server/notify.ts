import 'server-only';
import { db, hasDb } from '@/server/db';
import { env } from '@/server/env';
import { loadSettings } from '@/server/data';
import { bookingTable, esc, layout, sendEmail, type EmailResult } from '@/server/email';
import { sendWhatsApp, waDigits, whatsappProvider, type SendResult } from '@/server/whatsapp';
import { formatDate } from '@/lib/dates';
import { formatINR } from '@/lib/pricing';
import type { BookingRow } from '@/lib/types';

/**
 * OWNER ALERTS — every booking (online or offline) is sent to the owner by email + WhatsApp with
 * all guest details. Settings live in the `settings` table under the key "notifications"
 * (editable in Admin → Prices & info → Booking alerts); env vars are fallbacks.
 */
export type NotifyEvent = 'online_booking' | 'upi_submitted' | 'offline_booking' | 'test';

export type NotifySettings = {
  email: string;
  whatsapp: string;
  onlineBooking: boolean;
  upiSubmitted: boolean;
  offlineBooking: boolean;
};

export async function loadNotifySettings(): Promise<NotifySettings> {
  const contact = (await loadSettings()).contact;
  let stored: Partial<NotifySettings> = {};
  if (hasDb()) {
    try {
      const [row] = await db()<{ value: Partial<NotifySettings> }[]>`select value from settings where key = 'notifications'`;
      stored = row?.value ?? {};
    } catch (err) {
      console.error('[notify] could not read settings', (err as Error).message);
    }
  }
  return {
    email: stored.email || env.ownerEmail || contact.email || '',
    whatsapp: stored.whatsapp || env.ownerWhatsapp || contact.whatsapp || contact.phone || '',
    onlineBooking: stored.onlineBooking ?? true,
    upiSubmitted: stored.upiSubmitted ?? true,
    offlineBooking: stored.offlineBooking ?? true,
  };
}

const TITLES: Record<NotifyEvent, string> = {
  online_booking: 'New online booking',
  upi_submitted: 'UPI advance paid — please verify',
  offline_booking: 'Offline booking added',
  test: 'Test alert',
};

const STATUS: Record<string, string> = {
  pending_payment: 'Awaiting UPI advance',
  pending_verification: 'UPI advance submitted — verify in admin',
  paid: 'Advance paid',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

function adminUrl(): string {
  const p = (process.env.ADMIN_PATH || 'srushti-admin').replace(/^\/+|\/+$/g, '');
  return `${env.siteUrl}/${p}#bookings`;
}

const longDate = (iso: string) => formatDate(iso, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** Plain-text summary used for WhatsApp. */
export function bookingText(b: BookingRow, event: NotifyEvent, policies?: { checkIn: string; checkOut: string }): string {
  const balance = b.totalAmount - b.amountPaid;
  // Offline bookings: show the admin's note (last admin-notes line, without the "[time user]" stamp).
  const note = b.source === 'offline' && b.adminNotes ? (b.adminNotes.split('\n').pop() ?? '').replace(/^\[[^\]]*\]\s*/, '').replace(/^Offline booking added:?\s*/i, '') || null : null;
  // null = optional line that is left out; '' = intentional blank separator
  const lines: (string | null)[] = [
    `🌿 *${TITLES[event]}* — ${b.bookingCode}`,
    `Status: ${STATUS[b.status] ?? b.status} · ${b.source === 'offline' ? 'Offline (added in admin)' : 'Online'}`,
    '',
    `👤 Name: ${b.name}`,
    `📞 Phone: ${b.phone}`,
    b.email ? `✉️ Email: ${b.email}` : null,
    `📅 Check-in: ${longDate(b.checkIn)}${policies ? ` (from ${policies.checkIn})` : ''}`,
    `📅 Check-out: ${longDate(b.checkOut)}${policies ? ` (by ${policies.checkOut})` : ''}`,
    `🌙 Nights: ${b.nights} · 👥 Guests: ${b.guests}`,
    b.addons.length ? `🍽 Add-ons: ${b.addons.map((a) => `${a.label} (${formatINR(a.amount)})`).join(', ')}` : null,
    `💰 Total: ${formatINR(b.totalAmount)}${b.source === 'online' ? ` · Advance: ${formatINR(b.advanceAmount)}` : ''}`,
    `✅ Paid: ${formatINR(b.amountPaid)}${b.paymentMethod ? ` (${b.paymentMethod})` : ''} · Balance: ${formatINR(balance)}`,
    b.upiUtr ? `💳 UPI UTR: ${b.upiUtr}` : null,
    b.specialRequests ? `📝 Requests: ${b.specialRequests}` : null,
    note ? `🗒 Note: ${note}` : null,
    '',
    `Chat with guest: https://wa.me/${waDigits(b.phone)}`,
  ];
  return lines.filter((l): l is string => l !== null).join('\n').trim();
}

/** Rich HTML email with every detail + quick actions. */
function bookingEmail(b: BookingRow, event: NotifyEvent): { subject: string; html: string } {
  const subject = `🌿 ${TITLES[event]} · ${b.bookingCode} · ${b.name} · ${formatDate(b.checkIn)} → ${formatDate(b.checkOut)} · ${b.guests} guests`;
  const row = (k: string, v: string) => `<tr><td style="padding:4px 12px 4px 0;color:#6b6b60">${k}</td><td style="padding:4px 0;font-weight:600">${v}</td></tr>`;
  const btn = (href: string, label: string, bg: string) =>
    `<a href="${href}" style="display:inline-block;margin:4px 6px 4px 0;background:${bg};color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none;font-size:14px">${label}</a>`;
  const body = `
    <p style="margin:0 0 16px"><b>${esc(STATUS[b.status] ?? b.status)}</b> · ${b.source === 'offline' ? 'Offline booking (added in admin)' : 'Online booking'}</p>
    <h3 style="font-family:Georgia,serif;font-weight:500;margin:0 0 8px">Guest</h3>
    <table style="border-collapse:collapse;font-size:15px;margin-bottom:16px">
      ${row('Name', esc(b.name))}
      ${row('Phone', `<a href="tel:${esc(b.phone)}">${esc(b.phone)}</a>`)}
      ${b.email ? row('Email', `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>`) : ''}
      ${b.upiUtr ? row('UPI UTR', esc(b.upiUtr)) : ''}
      ${row('Payment method', esc(b.paymentMethod ?? '—'))}
      ${b.source === 'online' ? row('Online advance', formatINR(b.advanceAmount)) : ''}
    </table>
    <h3 style="font-family:Georgia,serif;font-weight:500;margin:0 0 8px">Stay</h3>
    ${bookingTable(b)}
    ${b.specialRequests ? `<p style="margin-top:16px"><b>Special requests:</b><br/>${esc(b.specialRequests)}</p>` : ''}
    ${b.adminNotes ? `<p style="margin-top:16px;color:#6b6b60;white-space:pre-wrap;font-size:13px">${esc(b.adminNotes)}</p>` : ''}
    <p style="margin-top:20px">
      ${btn(`https://wa.me/${waDigits(b.phone)}`, 'WhatsApp guest', '#25D366')}
      ${btn(`tel:${b.phone}`, 'Call guest', '#2f3a22')}
      ${btn(adminUrl(), 'Open admin panel', '#9a4f2f')}
    </p>`;
  return { subject, html: layout(TITLES[event], body) };
}

export type NotifyResult = { email: EmailResult; whatsapp: SendResult };

/**
 * Sends the owner alert. Never throws. Call it inside `after()` so the guest's request is not
 * slowed down and a failing alert can never break a booking.
 */
export async function notifyOwner(event: NotifyEvent, b: BookingRow): Promise<NotifyResult> {
  try {
    const [settings, site] = await Promise.all([loadNotifySettings(), loadSettings()]);
    const enabled =
      event === 'test' ||
      (event === 'online_booking' && settings.onlineBooking) ||
      (event === 'upi_submitted' && settings.upiSubmitted) ||
      (event === 'offline_booking' && settings.offlineBooking);
    if (!enabled) return { email: { ok: false, skipped: true, error: 'disabled' }, whatsapp: { ok: false, skipped: true, error: 'disabled' } };

    const mail = bookingEmail(b, event);
    const [email, whatsapp] = await Promise.all([
      settings.email ? sendEmail(settings.email, mail.subject, mail.html) : Promise.resolve<EmailResult>({ ok: false, skipped: true, error: 'No alert email set' }),
      settings.whatsapp
        ? sendWhatsApp(settings.whatsapp, bookingText(b, event, site.policies))
        : Promise.resolve<SendResult>({ ok: false, skipped: true, error: 'No alert WhatsApp number set' }),
    ]);
    if (!email.ok && !email.skipped) console.error(`[notify] ${event} email failed for ${b.bookingCode}: ${email.error}`);
    if (!whatsapp.ok && !whatsapp.skipped) console.error(`[notify] ${event} WhatsApp failed for ${b.bookingCode}: ${whatsapp.error}`);
    return { email, whatsapp };
  } catch (err) {
    console.error('[notify] unexpected error', err);
    const error = (err as Error).message;
    return { email: { ok: false, error }, whatsapp: { ok: false, error } };
  }
}

/** Security alert: the UPI ID guests pay to was changed. Always sent (cannot be switched off); never throws. */
export async function notifyUpiChanged(change: { from: string; to: string; payeeName: string; by: string }): Promise<void> {
  try {
    const s = await loadNotifySettings();
    const title = 'UPI ID changed';
    const warn = 'If this was not you, change your admin password and correct the UPI ID right away.';
    await Promise.all([
      s.email
        ? sendEmail(s.email, `⚠️ ${title} · Srushti Farm & Resort`, layout(title, `<p>Guests now pay the booking advance to <b>${esc(change.to)}</b> (${esc(change.payeeName)}).</p><p>Before: ${esc(change.from || 'not set')}<br/>Changed by: ${esc(change.by)}</p><p><b>${warn}</b></p>`))
        : null,
      s.whatsapp ? sendWhatsApp(s.whatsapp, `⚠️ *${title}*\nGuests now pay to: ${change.to} (${change.payeeName})\nBefore: ${change.from || 'not set'}\nChanged by: ${change.by}\n${warn}`) : null,
    ]);
  } catch (err) {
    console.error('[notify] UPI change alert failed', (err as Error).message);
  }
}

/** A guest sent a review on the website; it waits for the owner. Never throws. */
export async function notifyNewReview(r: { name: string; rating: number; body: string }): Promise<void> {
  try {
    const s = await loadNotifySettings();
    const title = 'New guest review';
    const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
    await Promise.all([
      s.email ? sendEmail(s.email, `${title} · ${r.name}`, layout(title, `<p><b>${esc(r.name)}</b> ${stars}</p><p style="white-space:pre-wrap">${esc(r.body)}</p><p>It is not public yet. Open Admin → Reviews to publish it.</p>`)) : null,
      s.whatsapp ? sendWhatsApp(s.whatsapp, `⭐ *${title}*\n${r.name} ${stars}\n${r.body.slice(0, 600)}\n\nNot public yet: publish it in Admin → Reviews.`) : null,
    ]);
  } catch (err) {
    console.error('[notify] review alert failed', (err as Error).message);
  }
}

/** What the admin panel shows about the alert setup (no secrets). */
export async function notifyStatus() {
  const s = await loadNotifySettings();
  return {
    settings: s,
    emailReady: Boolean(env.resendApiKey),
    emailFrom: env.emailFrom,
    whatsappProvider: whatsappProvider(),
  };
}
