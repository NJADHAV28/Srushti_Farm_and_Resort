import { cookies } from 'next/headers';
import { clearFailures, ensureAdminUser, findAdmin, getLock, recordFailure, verifyPassword } from '@/server/auth/admin';
import { SESSION_COOKIE, jwtReady, sessionCookieOptions, signSession } from '@/server/auth/session';
import { loginSchema } from '@/lib/validation';
import { clientIp, handler, HttpError, json, parseBody, rateLimitDb } from '@/server/api';
import { env } from '@/server/env';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/login — bcrypt check, then an httpOnly session cookie (JWT).
 * After 5 failed attempts the IP and the username are locked for 15 minutes.
 */
export const POST = handler(async (req: Request) => {
  if (!jwtReady()) throw new HttpError(503, 'Set JWT_SECRET (64 random characters) in your environment variables.');
  if (!env.adminUsername || (!env.adminPassword && !env.adminPasswordHash)) {
    throw new HttpError(503, 'Set ADMIN_USERNAME and ADMIN_PASSWORD in .env.local, then restart `npm run dev`.');
  }
  // Overall cap per visitor (on top of the 5-tries lockout below), so nobody can hammer the login.
  await rateLimitDb(`login:${clientIp(req)}`, 20, 15 * 60_000);
  const { username, password } = await parseBody(req, loginSchema);
  const keys = [`ip:${clientIp(req)}`, `user:${username.toLowerCase()}`];

  await ensureAdminUser();
  const lockedUntil = await getLock(keys);
  if (lockedUntil) {
    return json({ error: 'Too many failed attempts. Try again later.', lockedUntil }, 429);
  }

  const user = await findAdmin(username);
  const ok = await verifyPassword(user, password);
  if (!ok || !user) {
    const r = await recordFailure(keys);
    if (r.lockedUntil) return json({ error: 'Too many failed attempts. Login locked for 15 minutes.', lockedUntil: r.lockedUntil }, 429);
    return json({ error: `Invalid username or password. ${r.remaining} attempt${r.remaining === 1 ? '' : 's'} left.` }, 401);
  }

  await clearFailures(keys);
  const token = await signSession({ sub: user.username, ver: user.tokenVersion });
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions());
  return json({ ok: true });
});
