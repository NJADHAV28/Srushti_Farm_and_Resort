import 'server-only';
import { db, pgCode, PG } from '@/server/db';
import { env } from '@/server/env';
import { BookingError, getBooking } from '@/server/bookings';
import type { BookingRow } from '@/lib/types';

/**
 * Ensures the UPI advance can still be paid for a booking. An expired hold is re-activated if the
 * dates are still free (the EXCLUDE constraint rejects it otherwise).
 */
export async function ensurePayable(id: string): Promise<BookingRow> {
  const b = await getBooking(id);
  if (!b) throw new BookingError('Booking not found', 404);
  if (b.status === 'paid' || b.status === 'confirmed') throw new BookingError('The advance for this booking is already paid', 409, 'ALREADY_PAID');
  if (b.status === 'cancelled') throw new BookingError('This booking was cancelled', 409);
  if (b.status === 'pending_verification') throw new BookingError('Your UPI payment is already awaiting verification', 409);

  const holdGone = b.status === 'expired' || (b.holdExpiresAt && new Date(b.holdExpiresAt) < new Date());
  if (holdGone) {
    try {
      await db()`update bookings set status = 'pending_payment',
                   hold_expires_at = now() + ${`${env.holdMinutes} minutes`}::interval
                 where id = ${id}`;
    } catch (err) {
      if (pgCode(err) === PG.exclusionViolation) {
        throw new BookingError('Your hold expired and those dates have since been booked. Please choose new dates.', 409, 'DATES_UNAVAILABLE');
      }
      throw err;
    }
    return (await getBooking(id))!;
  }
  return b;
}

/** Amount the guest pays online now (the advance still due). */
export function advanceDue(b: BookingRow): number {
  return Math.max(0, b.advanceAmount - b.amountPaid);
}
