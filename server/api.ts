import 'server-only';
import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { ZodError, type ZodTypeAny, type z } from 'zod';
import { hasDb } from '@/server/db';
import { BookingError } from '@/server/bookings';
import { getAdminFromCookies, type AdminUser } from '@/server/auth/admin';
import { SITE_TAG } from '@/server/data';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, init?: number | ResponseInit) =>
  NextResponse.json(data, typeof init === 'number' ? { status: init } : init);

export async function parseBody<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.output<S>> {
  let body: unknown;
  try {
    body = await req.json();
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

export function revalidateSite() {
  // expire immediately so admin edits show on the very next page load
  revalidateTag(SITE_TAG, { expire: 0 });
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd?.split(',')[0] || req.headers.get('x-real-ip') || 'unknown').trim();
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
  if (++b.count > limit) throw new HttpError(429, 'Too many requests — please wait a minute and try again.');
}
