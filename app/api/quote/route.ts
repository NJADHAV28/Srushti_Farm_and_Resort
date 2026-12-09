import { buildQuote } from '@/server/bookings';
import { stayQuerySchema } from '@/lib/validation';
import { clientIp, handler, json, parseBody, rateLimit } from '@/server/api';

export const dynamic = 'force-dynamic';

/** POST /api/quote — authoritative server-side price for a stay. */
export const POST = handler(async (req: Request) => {
  rateLimit(`quote:${clientIp(req)}`, 60, 60_000);
  const input = await parseBody(req, stayQuerySchema);
  return json({ quote: await buildQuote(input) });
});
