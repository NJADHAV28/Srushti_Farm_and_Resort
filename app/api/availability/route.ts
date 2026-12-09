import { z } from 'zod';
import { getUnavailableNights } from '@/server/bookings';
import { addDays, isValidISODate, todayIST } from '@/lib/dates';
import { clientIp, handler, json, rateLimit } from '@/server/api';

export const dynamic = 'force-dynamic';

const query = z.object({
  from: z.string().refine(isValidISODate).optional(),
  to: z.string().refine(isValidISODate).optional(),
});

/** GET /api/availability?from=YYYY-MM-DD&to=YYYY-MM-DD → nights that are booked / blocked (no guest data). */
export const GET = handler(async (req: Request) => {
  rateLimit(`avail:${clientIp(req)}`, 120, 60_000);
  const params = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  const from = params.from ?? todayIST();
  let to = params.to ?? addDays(from, 120);
  if (to <= from) to = addDays(from, 1);
  if (to > addDays(from, 400)) to = addDays(from, 400);
  const nights = await getUnavailableNights(from, to);
  return json({ from, to, ...nights }, { headers: { 'Cache-Control': 'no-store' } });
});
