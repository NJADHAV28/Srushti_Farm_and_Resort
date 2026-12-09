import 'server-only';
import { z } from 'zod';
import { db } from '@/server/db';
import { BOOKING_COLUMNS, expireStaleHolds } from '@/server/bookings';
import { isValidISODate } from '@/lib/dates';
import type { BookingRow } from '@/lib/types';

export const filterSchema = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.enum(['all', 'pending_payment', 'pending_verification', 'paid', 'confirmed', 'cancelled', 'expired']).default('all'),
  from: z.string().refine(isValidISODate).optional(),
  to: z.string().refine(isValidISODate).optional(),
  limit: z.coerce.number().int().min(1).max(5000).default(200),
});

export async function queryBookings(params: z.infer<typeof filterSchema>) {
  const sql = db();
  await expireStaleHolds(sql);
  // Escape LIKE wildcards in the user's search text.
  const like = params.q ? `%${params.q.replace(/[%_\\]/g, (c) => '\\' + c)}%` : null;
  return sql<BookingRow[]>`
    select ${sql.unsafe(BOOKING_COLUMNS)} from bookings
    where (${params.status} = 'all' or status::text = ${params.status})
      and (${like}::text is null or name ilike ${like} or phone ilike ${like} or email ilike ${like}
           or booking_code ilike ${like} or upi_utr ilike ${like})
      and (${params.from ?? null}::date is null or check_out > ${params.from ?? null}::date)
      and (${params.to ?? null}::date is null or check_in <= ${params.to ?? null}::date)
    order by
      case when status = 'pending_verification' then 0 else 1 end,
      check_in desc
    limit ${params.limit}`;
}

