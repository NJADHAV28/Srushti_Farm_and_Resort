import { z } from 'zod';
import { getBooking } from '@/server/bookings';
import { clientIp, handler, HttpError, json, rateLimit } from '@/server/api';

export const dynamic = 'force-dynamic';

/** GET /api/bookings/:id — public status for the confirmation page (id is an unguessable UUID). */
export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  rateLimit(`bk:${clientIp(req)}`, 60, 60_000);
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) throw new HttpError(404, 'Booking not found');
  const b = await getBooking(id.data);
  if (!b) throw new HttpError(404, 'Booking not found');
  return json({
    booking: {
      id: b.id,
      bookingCode: b.bookingCode,
      name: b.name,
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      nights: b.nights,
      guests: b.guests,
      totalAmount: b.totalAmount,
      advanceAmount: b.advanceAmount,
      amountPaid: b.amountPaid,
      status: b.status,
      paymentMethod: b.paymentMethod,
      holdExpiresAt: b.holdExpiresAt,
    },
  });
});
