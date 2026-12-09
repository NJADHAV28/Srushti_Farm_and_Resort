import { handler, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';
import { filterSchema, queryBookings } from '@/server/admin-queries';
import { after } from 'next/server';
import { createBooking } from '@/server/bookings';
import { notifyOwner } from '@/server/notify';
import { offlineBookingSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

/** GET /api/admin/bookings?q=&status=&from=&to= */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const params = filterSchema.parse(Object.fromEntries(new URL(req.url).searchParams));
  return json({ bookings: await queryBookings(params) });
});

/**
 * POST /api/admin/bookings — add an OFFLINE booking (phone / walk-in). It is confirmed straight away
 * and goes through the same lock + EXCLUDE constraint as online bookings, so the two can never collide.
 */
export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const o = await parseBody(req, offlineBookingSchema);
  const { booking } = await createBooking(
    { name: o.name, phone: o.phone, email: o.email, checkIn: o.checkIn, checkOut: o.checkOut, guests: o.guests, addons: o.addons, specialRequests: o.specialRequests },
    {
      source: 'offline',
      amountPaid: o.amountPaid,
      paymentMethod: o.paymentMethod,
      totalOverride: typeof o.totalOverride === 'number' ? o.totalOverride : undefined,
      adminNote: `[${new Date().toISOString().slice(0, 16).replace('T', ' ')} ${admin.username}] Offline booking added${o.note ? `: ${o.note}` : ''}`,
    },
  );
  revalidateSite();
  after(() => notifyOwner('offline_booking', booking));
  return json({ booking }, 201);
});
