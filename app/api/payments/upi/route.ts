import { z } from 'zod';
import QRCode from 'qrcode';
import { db, pgCode, PG } from '@/server/db';
import { buildUpiLink, loadUpiSettings } from '@/server/upi';
import { getBooking } from '@/server/bookings';
import { advanceDue, ensurePayable } from '@/server/payments';
import { after } from 'next/server';
import { sendUpiPendingEmails } from '@/server/email';
import { notifyOwner } from '@/server/notify';
import { upiSubmitSchema } from '@/lib/validation';
import { clientIp, handler, HttpError, json, parseBody, rateLimit, rateLimitDb } from '@/server/api';

export const dynamic = 'force-dynamic';

/** GET /api/payments/upi?bookingId=… → UPI intent link + QR code (SVG data URL) for the advance that is due. */
export const GET = handler(async (req: Request) => {
  rateLimit(`upiq:${clientIp(req)}`, 60, 60_000);
  const upi = await loadUpiSettings();
  if (!upi.upiId) throw new HttpError(503, 'UPI payments are not configured');
  const bookingId = z.uuid().parse(new URL(req.url).searchParams.get('bookingId'));
  const booking = await ensurePayable(bookingId);
  const amount = advanceDue(booking);
  if (amount <= 0) throw new HttpError(409, 'Nothing to pay online for this booking.');
  const link = buildUpiLink({ upiId: upi.upiId, payeeName: upi.payeeName, amount, bookingCode: booking.bookingCode });
  const qr = await QRCode.toString(link, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1f3a2b', light: '#ffffff' } });
  return json({
    link,
    qrSvg: `data:image/svg+xml;base64,${Buffer.from(qr).toString('base64')}`,
    amount,
    total: booking.totalAmount,
    balance: booking.totalAmount - amount - booking.amountPaid,
    bookingCode: booking.bookingCode,
    upiId: upi.upiId,
    payeeName: upi.payeeName,
  });
});

/** POST /api/payments/upi { bookingId, utr } → booking moves to "pending_verification" for the admin to check. */
export const POST = handler(async (req: Request) => {
  await rateLimitDb(`upi:${clientIp(req)}`, 8, 10 * 60_000);
  const { bookingId, utr } = await parseBody(req, upiSubmitSchema);
  await ensurePayable(bookingId);
  let saved: number;
  try {
    const rows = await db()`
      update bookings set status = 'pending_verification', payment_method = 'upi', upi_utr = ${utr}, hold_expires_at = null
      where id = ${bookingId} and status = 'pending_payment' returning id`;
    saved = rows.length;
  } catch (err) {
    if (pgCode(err) === PG.uniqueViolation) throw new HttpError(409, 'This UTR has already been used for another booking.');
    throw err;
  }
  // The booking changed in the same moment (hold ran out, cancelled…): never say "received" when nothing was saved.
  if (!saved) throw new HttpError(409, 'Your booking changed while you were paying. Please submit the UTR again.');
  const booking = await getBooking(bookingId);
  if (booking) {
    after(async () => {
      await sendUpiPendingEmails(booking);
      await notifyOwner('upi_submitted', booking);
    });
  }
  return json({ ok: true, status: booking?.status });
});
