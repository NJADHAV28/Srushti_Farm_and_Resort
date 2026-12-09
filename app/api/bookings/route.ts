import { after } from 'next/server';
import { createBooking } from '@/server/bookings';
import { notifyOwner } from '@/server/notify';
import { bookingCreateSchema } from '@/lib/validation';
import { clientIp, handler, HttpError, json, parseBody, rateLimit } from '@/server/api';

export const dynamic = 'force-dynamic';

/**
 * POST /api/bookings — validates input, recomputes the price on the server and creates a
 * `pending_payment` booking inside a locked transaction (see lib/bookings.ts).
 */
export const POST = handler(async (req: Request) => {
  rateLimit(`book:${clientIp(req)}`, 8, 10 * 60_000);
  const input = await parseBody(req, bookingCreateSchema);
  if (input.website) throw new HttpError(400, 'Invalid submission');
  const { booking, quote } = await createBooking(input);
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
