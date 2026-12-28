import { z } from 'zod';
import { db } from '@/server/db';
import { addDays, isValidISODate } from '@/lib/dates';
import { DATES_LOCK, expireStaleHolds } from '@/server/bookings';
import { blockDatesSchema } from '@/lib/validation';
import { handler, HttpError, json, parseBody, requireAdmin, revalidateSite } from '@/server/api';

export const dynamic = 'force-dynamic';

/** GET /api/admin/calendar?from&to → bookings (with names) + blocked dates for the admin calendar. */
export const GET = handler(async (req: Request) => {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const from = z.string().refine(isValidISODate).parse(sp.get('from'));
  const to = z.string().refine(isValidISODate).parse(sp.get('to'));
  const sql = db();
  await expireStaleHolds(sql);
  const bookings = await sql`
    select id, booking_code as "bookingCode", name, guests, status::text as status,
           check_in::text as "checkIn", check_out::text as "checkOut"
    from bookings
    where status in ('pending_payment','pending_verification','paid','confirmed')
      and stay && daterange(${from}::date, ${to}::date, '[)')
    order by check_in`;
  const blocked = await sql`
    select day::text as day, reason from blocked_dates where day >= ${from}::date and day < ${to}::date order by day`;
  return json({ bookings, blocked });
});

/** POST { from, to, reason } → block every night in [from, to] (inclusive). Refuses nights that have bookings. */
export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const { from, to, reason } = await parseBody(req, blockDatesSchema);
  const sql = db();
  await expireStaleHolds(sql);
  // Same lock as new bookings, so a booking and a block can never both take a date.
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(${DATES_LOCK})`;
    const clash = await tx<{ code: string }[]>`
      select booking_code as code from bookings
      where status in ('pending_payment','pending_verification','paid','confirmed')
        and stay && daterange(${from}::date, ${addDays(to, 1)}::date, '[)') limit 1`;
    if (clash.length) throw new HttpError(409, `Booking ${clash[0].code} overlaps those dates — cancel it first`);
    await tx`
      insert into blocked_dates (day, reason)
      select d::date, ${reason || null}::text from generate_series(${from}::date, ${to}::date, interval '1 day') d
      on conflict (day) do update set reason = excluded.reason`;
  });
  revalidateSite();
  return json({ ok: true });
});

/** DELETE { from, to } → unblock. */
export const DELETE = handler(async (req: Request) => {
  await requireAdmin();
  const { from, to } = await parseBody(req, blockDatesSchema);
  await db()`delete from blocked_dates where day between ${from}::date and ${to}::date`;
  revalidateSite();
  return json({ ok: true });
});
