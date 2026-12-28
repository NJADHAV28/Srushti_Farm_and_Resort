import { db, hasDb } from '@/server/db';
import { clientIp, json, rateLimit } from '@/server/api';

export const dynamic = 'force-dynamic';

/** GET /api/health: for uptime monitors. 200 when the site and its database answer, otherwise 503. No details are given away. */
export async function GET(req: Request) {
  const reply = (ok: boolean) => json({ ok }, { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
  try {
    rateLimit(`health:${clientIp(req)}`, 30, 60_000);
  } catch {
    return json({ error: 'Too many requests' }, 429);
  }
  if (!hasDb()) return reply(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([db()`select 1`, new Promise((_, no) => (timer = setTimeout(() => no(new Error('timeout')), 8000)))]);
    return reply(true);
  } catch (err) {
    console.error('[health]', (err as Error).message);
    return reply(false);
  } finally {
    clearTimeout(timer);
  }
}
