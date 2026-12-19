import { after } from 'next/server';
import { createBooking } from '@/server/bookings';
import { notifyOwner } from '@/server/notify';
import { bookingCreateSchema } from '@/lib/validation';
import { clientIp, handler, HttpError, json, parseBody, rateLimitDb } from '@/server/api';
import { LEGAL_VERSION } from '@/lib/legal';

export const dynamic = 'force-dynamic';

/**
 * POST /api/bookings — validates input, recomputes the price on the server and creates a
 * `pending_payment` booking inside a locked transaction (see lib/bookings.ts).
 */
export const POST = handler(async (req: Request) => {
  await rateLimitDb(`book:${clientIp(req)}`, 6, 10 * 60_000);
  const input = await parseBody(req, bookingCreateSchema);
  if (input.website) throw new HttpError(400, 'Invalid submission');
  // input.consent is checked by the schema (must be true); record when and which version was accepted.
  const { booking, quote } = await createBooking({ ...input, consentVersion: LEGAL_VERSION });
  // Owner alert (email + WhatsApp) with all guest details — after the response, never blocking.
  after(() => notifyOwner('online_booking', booking));
  return json(
    {
      booking: {
        id: booking.id,
        bookingCode: booking.bookingCode,
        totalAmount: booking.totalAmount,
        advanceAmount: booking.advanceAmount,
        holdExpiresAt: booking.holdExpiresAt,
        status: booking.status,
      },
      quote,
    },
    201,
  );
});
