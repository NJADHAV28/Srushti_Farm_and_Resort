import 'server-only';
import { db, pgCode, PG } from '@/server/db';
import { env } from '@/server/env';
import { BookingError, DATES_LOCK, getBooking } from '@/server/bookings';
import { todayIST } from '@/lib/dates';
import type { BookingRow } from '@/lib/types';

/** After this long an unpaid booking cannot be revived, so nobody can keep dates held for free. */
const REVIVE_HOURS = 48;

/**
 * Ensures the UPI advance can still be paid for a booking. A hold that ran out is re-activated only
 * while the booking is recent, its dates are in the future, not blocked by the admin and not taken
 * (EXCLUDE constraint), and only if its status has not changed meanwhile (e.g. cancelled).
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
      const revived = await db().begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(${DATES_LOCK})`;
        const rows = await tx`
          update bookings set status = 'pending_payment', hold_expires_at = now() + ${`${env.holdMinutes} minutes`}::interval
          where id = ${id} and status in ('pending_payment', 'expired')
            and check_in >= ${todayIST()}::date
            and created_at > now() - ${`${REVIVE_HOURS} hours`}::interval
            and not exists (select 1 from blocked_dates d where d.day >= check_in and d.day < check_out)
          returning id`;
        return rows.length > 0;
      });
      if (!revived) throw new BookingError('This booking has expired. Please choose your dates again. If you already paid, contact us with your UTR number.', 409, 'EXPIRED');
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
