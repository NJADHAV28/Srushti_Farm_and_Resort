/**
 * Admin session JWT (used by proxy.ts and route handlers — Node.js runtime).
 * HS256, 8 hour lifetime, stored in an httpOnly / Secure / SameSite=Strict cookie.
 */
import 'server-only';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'sfr_admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 8;

export type AdminClaims = { sub: string; ver: number };

let cached: Uint8Array | null = null;

/**
 * JWT_SECRET from the environment. For local development without one, a random secret is
 * generated once and kept in .data/jwt-secret (git-ignored). Production on Vercel must set it.
 */
function secret(): Uint8Array {
  if (cached) return cached;
  const s = process.env.JWT_SECRET?.trim();
  if (s && s.length >= 32 && !/[<>]/.test(s)) return (cached = new TextEncoder().encode(s));
  // Live site (production build with a real database, or any cloud host): a real secret is required.
  const live = process.env.NODE_ENV === 'production' && Boolean(process.env.DATABASE_URL?.trim());
  const workers = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';
  if (live || workers || process.env.VERCEL || process.env.CF_PAGES || process.env.CLOUDFLARE_ACCOUNT_ID) {
    throw new Error('JWT_SECRET must be set to at least 32 random characters');
  }
  const file = path.join(/*turbopackIgnore: true*/ process.cwd(), '.data', 'jwt-secret');
  let local = '';
  try {
    local = fs.readFileSync(file, 'utf8').trim();
  } catch {}
  if (local.length < 32) {
    local = randomBytes(32).toString('hex');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, local, { mode: 0o600 });
  }
  return (cached = new TextEncoder().encode(local));
}

export function jwtReady(): boolean {
  try {
    secret();
    return true;
  } catch {
    return false;
  }
}

export async function signSession(claims: AdminClaims): Promise<string> {
  return new SignJWT({ ver: claims.ver })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setIssuer('srushti-admin')
    .setAudience('srushti-admin')
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<AdminClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: 'srushti-admin', audience: 'srushti-admin', algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || typeof payload.ver !== 'number') return null;
    return { sub: payload.sub, ver: payload.ver };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && !/^http:\/\/localhost/.test(process.env.NEXT_PUBLIC_SITE_URL ?? ''),
    sameSite: 'strict' as const,
    path: '/',
    maxAge,
  };
}
