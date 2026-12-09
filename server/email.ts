import 'server-only';
import { env } from '@/server/env';
import { formatDate } from '@/lib/dates';
import { formatINR } from '@/lib/pricing';
import { SITE } from '@/lib/content';
import type { BookingRow } from '@/lib/types';

export type EmailResult = { ok: boolean; skipped?: boolean; error?: string };

/** Sends email via Resend's REST API. Never throws; skips (with a log) when RESEND_API_KEY is not set. */
export async function sendEmail(to: string | string[], subject: string, html: string): Promise<EmailResult> {
  if (!to || (Array.isArray(to) && !to.length)) return { ok: false, skipped: true, error: 'No email address' };
  if (!env.resendApiKey) {
    console.info(`[email] RESEND_API_KEY not set — skipped "${subject}"`);
    return { ok: false, skipped: true, error: 'Email is not set up (RESEND_API_KEY missing)' };
  }
  try {
    const res = await fetch(env.resendEndpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.emailFrom, to, subject, html }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error('[email] send failed', res.status, text);
      return { ok: false, error: `Resend ${res.status}: ${text.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (err) {
    console.error('[email] send error', err);
    return { ok: false, error: (err as Error).message };
  }
}
const send = sendEmail;

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function whatsappLink(number: string, text: string): string {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function bookingTable(b: BookingRow): string {
  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#6b6b60">${k}</td><td style="padding:6px 0;font-weight:600">${v}</td></tr>`;
  return `<table style="border-collapse:collapse;font-size:15px">
    ${row('Booking ID', esc(b.bookingCode))}
    ${row('Guest', esc(b.name))}
    ${row('Check-in', formatDate(b.checkIn))}
    ${row('Check-out', formatDate(b.checkOut))}
    ${row('Nights', String(b.nights))}
    ${row('Guests', String(b.guests))}
    ${b.addons.length ? row('Add-ons', b.addons.map((a) => esc(a.label)).join(', ')) : ''}
    ${row('Total', formatINR(b.totalAmount))}
    ${row('Paid', formatINR(b.amountPaid))}
    ${b.totalAmount - b.amountPaid > 0 ? row('Balance at check-in', formatINR(b.totalAmount - b.amountPaid)) : ''}
  </table>`;
}

export function layout(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f5efe2;font-family:Segoe UI,Arial,sans-serif;color:#1f1f1b">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <p style="font-family:Georgia,serif;font-size:13px;letter-spacing:.3em;text-transform:uppercase;color:#a8832f;margin:0 0 8px">${SITE.name}</p>
    <h1 style="font-family:Georgia,serif;font-weight:500;font-size:28px;margin:0 0 20px;color:#1f3a2b">${title}</h1>
    <div style="background:#fff;border-radius:16px;padding:24px">${body}</div>
    <p style="font-size:12px;color:#6b6b60;margin-top:24px">${esc(SITE.address.plusCode)}, ${SITE.address.street}, ${SITE.address.locality}, ${SITE.address.region} ${SITE.address.postalCode}</p>
  </div></body></html>`;
}

export async function sendBookingPaidEmails(b: BookingRow, contact: { whatsapp: string; phone: string }) {
  const link = `${env.siteUrl}/booking/${b.id}`;
  const wa = contact.whatsapp ? whatsappLink(contact.whatsapp, `Hi! My booking ${b.bookingCode} is confirmed for ${formatDate(b.checkIn)}.`) : '';
  await send(
    b.email,
    `Booking confirmed · ${b.bookingCode} · ${SITE.name}`,
    layout(
      'Your stay is booked 🌿',
      `<p>Namaskar ${esc(b.name.split(' ')[0])}, thank you for choosing Srushti. Your advance of <b>${formatINR(b.amountPaid)}</b> has been received and your dates are reserved.${b.totalAmount - b.amountPaid > 0 ? ` The balance of <b>${formatINR(b.totalAmount - b.amountPaid)}</b> is payable at check-in.` : ''}</p>
       ${bookingTable(b)}
       <p style="margin-top:20px"><a href="${link}" style="background:#1f3a2b;color:#f5efe2;padding:12px 20px;border-radius:999px;text-decoration:none">View booking</a>
       ${wa ? `&nbsp; <a href="${wa}" style="color:#1f3a2b">Chat on WhatsApp</a>` : ''}</p>`,
    ),
  );
}

export async function sendUpiPendingEmails(b: BookingRow) {
  await send(
    b.email,
    `Payment received for verification · ${b.bookingCode}`,
    layout(
      'We’re verifying your UPI payment',
      `<p>Thanks ${esc(b.name.split(' ')[0])}! We’ve received your UPI reference <b>${esc(b.upiUtr ?? '')}</b> for the advance of <b>${formatINR(b.advanceAmount)}</b>. Your dates are held while we verify it — usually within a few hours. You’ll get another email once it’s confirmed.</p>${bookingTable(b)}`,
    ),
  );
}

export async function sendCancellationEmail(b: BookingRow) {
  await send(b.email, `Booking cancelled · ${b.bookingCode}`, layout('Your booking was cancelled', `<p>Your booking ${esc(b.bookingCode)} has been cancelled. If you paid, our team will contact you about the refund as per the cancellation policy.</p>${bookingTable(b)}`));
}
