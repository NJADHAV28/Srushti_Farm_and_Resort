import 'server-only';
import { randomInt } from 'node:crypto';
import { db, pgCode, PG } from '@/server/db';
import { env } from '@/server/env';
import { addDays, nightsBetween, todayIST } from '@/lib/dates';
import { advanceFor, quoteStay, type Quote } from '@/lib/pricing';
import { readSettings } from '@/server/data';
import type { BookingRow, SiteSettings } from '@/lib/types';

export const ACTIVE_STATUSES = ['pending_payment', 'pending_verification', 'paid', 'confirmed'] as const;

/** The database refuses longer stays (bookings.nights check). */
const MAX_NIGHTS = 30;

/** Every change that takes or frees dates runs one at a time under this transaction lock. */
export const DATES_LOCK = 727001;

export class BookingError extends Error {
  constructor(
    message: string,
    public status = 400,
    public code = 'BOOKING_ERROR',
  ) {
    super(message);
  }
}

/** SFR-XXXXXX using an alphabet without look-alike characters. */
export function generateBookingCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += alphabet[randomInt(alphabet.length)];
  return `SFR-${s}`;
}

/** Shared SELECT list mapping snake_case columns → BookingRow. */
export const BOOKING_COLUMNS = `
  id, booking_code as "bookingCode", name, phone, email,
  check_in::text as "checkIn", check_out::text as "checkOut", nights, guests,
  room_amount as "roomAmount", addons, addons_amount as "addonsAmount", total_amount as "totalAmount",
  advance_amount as "advanceAmount", amount_paid as "amountPaid", source,
  special_requests as "specialRequests", status, payment_method as "paymentMethod",
  upi_utr as "upiUtr", upi_verified_at as "upiVerifiedAt", paid_at as "paidAt",
  hold_expires_at as "holdExpiresAt", admin_notes as "adminNotes", created_at as "createdAt"`;

/** Mark payment holds that ran out as expired so their dates become bookable again. */
export async function expireStaleHolds(sql = db()) {
  await sql`update bookings set status = 'expired'
            where status = 'pending_payment' and hold_expires_at is not null and hold_expires_at < now()`;
}

/**
 * Nights that cannot be booked between [from, to): booked by an active booking (online OR offline)
 * or blocked by the admin. Returned as plain lists of YYYY-MM-DD — the public calendar never sees guest data.
 */
export async function getUnavailableNights(from: string, to: string) {
  // One query (the database can be ~100 ms away). Holds that ran out are skipped here and marked
  // expired by the next booking or admin action.
  const rows = await db()<{ day: string; blocked: boolean }[]>`
    select distinct d::date::text as day, false as blocked
    from bookings b, generate_series(b.check_in, b.check_out - 1, interval '1 day') d
    where b.status in ('pending_payment','pending_verification','paid','confirmed')
      and not (b.status = 'pending_payment' and coalesce(b.hold_expires_at < now(), false))
      and b.stay && daterange(${from}::date, ${to}::date, '[)')
      and d >= ${from}::date and d < ${to}::date
    union all
    select day::text, true from blocked_dates where day >= ${from}::date and day < ${to}::date
    order by day`;
  return { booked: rows.filter((r) => !r.blocked).map((r) => r.day), blocked: rows.filter((r) => r.blocked).map((r) => r.day) };
}

export type SlotConflict = { kind: 'booking' | 'blocked'; code?: string; name?: string; source?: string; status?: string; from: string; to: string; reason?: string | null };

/** Everything that overlaps [checkIn, checkOut): used by the admin "is this slot free?" check. */
export async function findConflicts(checkIn: string, checkOut: string, excludeId?: string): Promise<SlotConflict[]> {
  const sql = db();
  await expireStaleHolds(sql);
  const bookingsQ = sql<{ code: string; name: string; source: string; status: string; from: string; to: string }[]>`
    select booking_code as code, name, source, status::text as status, check_in::text as "from", check_out::text as "to"
    from bookings
    where status::text in ${sql(ACTIVE_STATUSES as unknown as string[])}
      and stay && daterange(${checkIn}::date, ${checkOut}::date, '[)')
      and (${excludeId ?? null}::uuid is null or id <> ${excludeId ?? null}::uuid)
    order by check_in`;
  const blockedQ = sql<{ day: string; reason: string | null }[]>`
    select day::text as day, reason from blocked_dates where day >= ${checkIn}::date and day < ${checkOut}::date order by day`;
  const [bookings, blocked] = await Promise.all([bookingsQ, blockedQ]);
  return [
    ...bookings.map((b) => ({ kind: 'booking' as const, ...b })),
    ...blocked.map((d) => ({ kind: 'blocked' as const, from: d.day, to: addDays(d.day, 1), reason: d.reason })),
  ];
}

export async function buildQuote(
  input: { checkIn: string; checkOut: string; guests: number; addons: string[] },
  opts: { admin?: boolean; settings?: SiteSettings } = {},
): Promise<Quote> {
  const settings = opts.settings ?? (await readSettings());
  const nights = nightsBetween(input.checkIn, input.checkOut);
  const today = todayIST();
  if (input.checkIn < (opts.admin ? addDays(today, -1) : today)) throw new BookingError('Check-in date is in the past');
  if (input.checkIn > addDays(today, 540)) throw new BookingError('Bookings open up to 18 months ahead');
  if (nights > MAX_NIGHTS) throw new BookingError(`A booking can be at most ${MAX_NIGHTS} nights. Split longer stays into two bookings.`);
  if (!opts.admin && nights > settings.pricing.maxNights) {
    throw new BookingError(`Stays are limited to ${settings.pricing.maxNights} nights online — please call us for longer stays`);
  }
  if (!opts.admin && input.guests > settings.pricing.maxGuests) {
    throw new BookingError(`Maximum ${settings.pricing.maxGuests} guests — please call us for larger groups`);
  }
  return quoteStay(input.guests, nights, settings.pricing, input.addons, settings.addons);
}

type NewBooking = {
  name: string;
  phone: string;
  email: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  addons: string[];
  specialRequests?: string;
  /** Version of the Terms/Privacy text the guest accepted (online bookings). */
  consentVersion?: string;
};

type OfflineOptions = {
  /** Offline bookings from the admin panel are confirmed immediately. */
  source: 'offline';
  amountPaid: number;
  paymentMethod: 'cash' | 'upi' | 'bank';
  totalOverride?: number;
  adminNote?: string;
};

/**
 * Creates a booking.
 *  • Online (default): status `pending_payment`, dates held for BOOKING_HOLD_MINUTES while the guest
 *    pays the UPI advance.
 *  • Offline (admin): status `confirmed` straight away with the amount already received.
 *
 * Online and offline bookings live in the same table, so they can never collide:
 *  1. A transaction-scoped advisory lock serialises every booking attempt.
 *  2. Inside the transaction blocked dates and overlapping active bookings are re-checked.
 *  3. The `bookings_no_overlap` EXCLUDE constraint makes an overlap impossible at the DB level.
 */
export async function createBooking(input: NewBooking, offline?: OfflineOptions): Promise<{ booking: BookingRow; quote: Quote }> {
  const settings = await readSettings();
  const quote = await buildQuote(input, { admin: Boolean(offline), settings });
  const total = offline?.totalOverride ?? quote.total;
  const advance = offline ? Math.min(offline.amountPaid, total) : advanceFor(total, settings.pricing);
  const sql = db();

  try {
    const booking = await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(${DATES_LOCK})`;
      await expireStaleHolds(tx as unknown as typeof sql);

      const blocked = await tx`
        select 1 from blocked_dates where day >= ${input.checkIn}::date and day < ${input.checkOut}::date limit 1`;
      if (blocked.length) throw new BookingError('Some of those dates are not available. Please pick different dates.', 409, 'DATES_UNAVAILABLE');

      const overlap = await tx<{ code: string; name: string; source: string }[]>`
        select booking_code as code, name, source from bookings
        where status::text in ${tx(ACTIVE_STATUSES as unknown as string[])}
          and stay && daterange(${input.checkIn}::date, ${input.checkOut}::date, '[)')
        limit 1`;
      if (overlap.length) {
        throw new BookingError(
          offline
            ? `These dates overlap ${overlap[0].source} booking ${overlap[0].code} (${overlap[0].name}).`
            : 'Sorry — those dates were just booked. Please pick different dates.',
          409,
          'DATES_UNAVAILABLE',
        );
      }

      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const [row] = await tx<BookingRow[]>`
            insert into bookings (
              booking_code, name, phone, email, check_in, check_out, nights, guests,
              room_amount, addons, addons_amount, total_amount, advance_amount, amount_paid, source,
              special_requests, status, payment_method, paid_at, hold_expires_at, admin_notes,
              consent_at, consent_version
            ) values (
              ${generateBookingCode()}, ${input.name}, ${input.phone}, ${input.email},
              ${input.checkIn}::date, ${input.checkOut}::date, ${quote.nights}, ${quote.guests},
              ${quote.roomTotal}, ${tx.json(quote.addons)}, ${quote.addonsTotal}, ${total}, ${advance},
              ${offline ? Math.min(offline.amountPaid, total) : 0}, ${offline ? 'offline' : 'online'},
              ${input.specialRequests || null},
              ${offline ? 'confirmed' : 'pending_payment'},
              ${offline ? (offline.amountPaid > 0 ? offline.paymentMethod : null) : null},
              ${offline && offline.amountPaid > 0 ? new Date() : null},
              ${offline ? null : new Date(Date.now() + env.holdMinutes * 60_000)},
              ${offline?.adminNote || null},
              ${input.consentVersion ? new Date() : null}, ${input.consentVersion || null}
            )
            returning ${tx.unsafe(BOOKING_COLUMNS)}`;
          return row;
        } catch (err) {
          if (pgCode(err) === PG.uniqueViolation && String((err as Error).message).includes('booking_code')) continue;
          throw err;
        }
      }
      throw new BookingError('Could not allocate a booking id, please retry', 500);
    });
    return { booking: booking as BookingRow, quote: { ...quote, total, advance, balance: total - advance } };
  } catch (err) {
    if (pgCode(err) === PG.exclusionViolation) {
      throw new BookingError('Sorry — those dates were just booked. Please pick different dates.', 409, 'DATES_UNAVAILABLE');
    }
    throw err;
  }
}

export async function getBooking(id: string): Promise<BookingRow | null> {
  const sql = db();
  const [row] = await sql<BookingRow[]>`select ${sql.unsafe(BOOKING_COLUMNS)} from bookings where id = ${id}`;
  return row ?? null;
}

/**
 * Records a payment.
 *  • `advance` — the UPI advance was verified: amount_paid ≥ advance, status → paid (advance received).
 *  • `full`    — the whole amount is settled (e.g. balance collected at check-in).
 * If the hold had already expired we re-activate it — this only succeeds when nobody else took the
 * dates meanwhile (EXCLUDE constraint); otherwise the booking is flagged for a refund.
 */
export async function recordPayment(
  id: string,
  fields: { method: 'upi' | 'cash' | 'bank'; kind: 'advance' | 'full'; upiVerified?: boolean },
): Promise<{ booking: BookingRow | null; conflict: boolean }> {
  const sql = db();
  try {
    const [row] = await sql<BookingRow[]>`
      update bookings set
        status = case when status = 'confirmed' then status else 'paid'::booking_status end,
        payment_method = coalesce(payment_method, ${fields.method}),
        amount_paid = case when ${fields.kind} = 'full' then total_amount else greatest(amount_paid, advance_amount) end,
        upi_verified_at = case when ${!!fields.upiVerified} then now() else upi_verified_at end,
        paid_at = coalesce(paid_at, now()),
        hold_expires_at = null
      where id = ${id} and status in ('pending_payment','pending_verification','expired','paid','confirmed')
      returning ${sql.unsafe(BOOKING_COLUMNS)}`;
    return { booking: row ?? null, conflict: false };
  } catch (err) {
    if (pgCode(err) !== PG.exclusionViolation) throw err;
    await sql`
      update bookings set
        admin_notes = concat_ws(E'\n', admin_notes, ${`[${new Date().toISOString()}] PAYMENT RECEIVED AFTER HOLD EXPIRED AND DATES WERE TAKEN — REFUND REQUIRED`}::text)
      where id = ${id}`;
    return { booking: await getBooking(id), conflict: true };
  }
}
