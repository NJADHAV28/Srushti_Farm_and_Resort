import 'server-only';
import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { ZodError, type ZodTypeAny, type z } from 'zod';
import { db, hasDb, onWorkers, PG, pgCode } from '@/server/db';
import { BookingError } from '@/server/bookings';
import { getAdminFromCookies, verifyPassword, type AdminUser } from '@/server/auth/admin';
import { SITE_TAG } from '@/server/data';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, init?: number | ResponseInit) =>
  NextResponse.json(data, typeof init === 'number' ? { status: init } : init);

const MAX_BODY_BYTES = 64 * 1024;

/** Reads the body but stops at 64 KB, also when the sender leaves out Content-Length (which proxy.ts checks). */
async function readLimited(req: Request): Promise<string> {
  const reader = req.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      throw new HttpError(413, 'Request too large');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function parseBody<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.output<S>> {
  let body: unknown;
  const text = await readLimited(req);
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }
  return schema.parse(body);
}

/** Wraps a route handler with uniform error handling. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      if (!hasDb()) throw new HttpError(503, 'Online booking is not available right now. Please contact us to book.');
      return await fn(...args);
    } catch (err) {
      if (err instanceof ZodError) {
        return json({ error: err.issues[0]?.message ?? 'Invalid input', issues: err.flatten().fieldErrors }, 422);
      }
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      if (err instanceof BookingError) return json({ error: err.message, code: err.code }, err.status);
      const code = pgCode(err);
      if (code === PG.undefinedColumn || code === PG.undefinedTable) {
        console.error('[api] The database is older than the website code. Run `npm run db:migrate`, then try again.');
      }
      console.error('[api] unhandled error', err);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  };
}

/** Use inside admin route handlers: full check (JWT + token version against DB). */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdminFromCookies();
  if (!admin) throw new HttpError(401, 'Not authenticated');
  return admin;
}

/**
 * Re-checks the signed-in admin's password before a sensitive change, with a limit on guesses:
 * someone who finds an open session must not be able to work the password out.
 */
export async function confirmPassword(admin: AdminUser, password: string): Promise<void> {
  await rateLimitDb(`pwcheck:${admin.id}`, 8, 15 * 60_000);
  // 400, not 401: the session itself is still valid.
  if (!(await verifyPassword(admin, password))) throw new HttpError(400, 'Current password is incorrect');
  await db()`delete from rate_limits where key = ${`pwcheck:${admin.id}`}`.catch(() => {});
}

export function revalidateSite() {
  // expire immediately so admin edits show on the very next page load
  revalidateTag(SITE_TAG, { expire: 0 });
}

/**
 * The visitor's IP, used only as the key for rate limits.
 * - Cloudflare Workers: `cf-connecting-ip`, set by Cloudflare and impossible for visitors to fake.
 * - CLIENT_IP_HEADER (optional): name of the header your host's proxy sets to the real visitor IP.
 * - Otherwise (Vercel, Hostinger, VPS behind a proxy): x-real-ip, then the first x-forwarded-for entry.
 * `cf-connecting-ip` is ignored outside Cloudflare, where a visitor could send it to dodge rate limits.
 */
export function clientIp(req: Request): string {
  const custom = process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  const ip =
    (onWorkers ? req.headers.get('cf-connecting-ip') : null) ||
    (custom ? req.headers.get(custom)?.split(',')[0] : null) ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0] ||
    'unknown';
  return ip.trim().slice(0, 64);
}

const TOO_MANY = 'Too many requests — please wait a few minutes and try again.';

/**
 * Rate limit stored in the database, so it holds across server restarts and every serverless
 * instance. Use for anything that writes data or sends messages. Falls back to the in-memory
 * limiter if the database is briefly unreachable.
 */
export async function rateLimitDb(key: string, limit: number, windowMs: number) {
  let hits: number;
  try {
    const [row] = await db()<{ hits: number }[]>`
      insert into rate_limits (key, hits, reset_at) values (${key}, 1, now() + ${`${windowMs} milliseconds`}::interval)
      on conflict (key) do update set
        hits = case when rate_limits.reset_at < now() then 1 else rate_limits.hits + 1 end,
        reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
      returning hits`;
    hits = row.hits;
    // Occasionally clear out old counters.
    if (Math.random() < 0.02) await db()`delete from rate_limits where reset_at < now() - interval '1 day'`;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    return rateLimit(key, limit, windowMs);
  }
  if (hits > limit) throw new HttpError(429, TOO_MANY);
}

/** Tiny per-instance rate limiter for public endpoints (best effort on serverless). */
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return;
  }
  if (++b.count > limit) throw new HttpError(429, TOO_MANY);
}
