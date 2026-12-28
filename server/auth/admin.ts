import 'server-only';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { db } from '@/server/db';
import { env } from '@/server/env';
import { SESSION_COOKIE, verifySession } from '@/server/auth/session';

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
const BCRYPT_ROUNDS = 12;

// A real bcrypt hash (created once per instance) so an unknown username takes as long as a wrong password.
let dummyHash: string | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync('timing-equaliser', BCRYPT_ROUNDS));

export type AdminUser = { id: string; username: string; passwordHash: string; tokenVersion: number };

/**
 * First run: create the admin user from ADMIN_USERNAME + ADMIN_PASSWORD_HASH (preferred) or
 * ADMIN_PASSWORD (hashed with bcrypt before it is stored). Afterwards the bcrypt hash in the
 * database is the source of truth, so "Change password" in the dashboard keeps working.
 */
export async function ensureAdminUser(): Promise<void> {
  const sql = db();
  const [{ count }] = await sql<{ count: number }[]>`select count(*)::int as count from admin_users`;
  if (count > 0) return;
  if (!env.adminUsername || (!env.adminPasswordHash && !env.adminPassword)) {
    throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD_HASH (or ADMIN_PASSWORD) to bootstrap the admin account');
  }
  if (env.adminPasswordHash && !/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(env.adminPasswordHash)) {
    // Storing a damaged hash would lock the owner out for good.
    throw new Error('ADMIN_PASSWORD_HASH is not a valid bcrypt hash. Create it with scripts/hash-password.mjs; in .env files write every $ as \\$');
  }
  const hash = env.adminPasswordHash || (await bcrypt.hash(env.adminPassword, BCRYPT_ROUNDS));
  await sql`insert into admin_users (username, password_hash) values (${env.adminUsername}, ${hash}) on conflict (username) do nothing`;
}

/** Capitals don't matter in the username (phone keyboards change them); the password stays exact. */
export async function findAdmin(username: string): Promise<AdminUser | null> {
  const [row] = await db()<AdminUser[]>`
    select id, username, password_hash as "passwordHash", token_version as "tokenVersion"
    from admin_users where lower(username) = lower(${username})
    order by (username = ${username}) desc limit 1`;
  return row ?? null;
}

export async function verifyPassword(user: AdminUser | null, password: string): Promise<boolean> {
  const ok = await bcrypt.compare(password, user?.passwordHash ?? getDummyHash());
  return Boolean(user) && ok;
}

export async function setPassword(userId: string, password: string): Promise<void> {
  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  // Bumping token_version signs out every other session.
  await db()`update admin_users set password_hash = ${hash}, token_version = token_version + 1, updated_at = now() where id = ${userId}`;
}

// ── Brute-force protection (stored in Postgres so it works across serverless instances) ──

export async function getLock(keys: string[]): Promise<Date | null> {
  const rows = await db()<{ lockedUntil: Date | null }[]>`
    select locked_until as "lockedUntil" from login_attempts where key in ${db()(keys)} and locked_until > now()
    order by locked_until desc limit 1`;
  return rows[0]?.lockedUntil ?? null;
}

/** Records a failed attempt for each key; locks the key for LOCK_MINUTES after MAX_FAILED_ATTEMPTS. */
export async function recordFailure(keys: string[]): Promise<{ remaining: number; lockedUntil: Date | null }> {
  const sql = db();
  let remaining = MAX_FAILED_ATTEMPTS;
  let lockedUntil: Date | null = null;
  for (const key of keys) {
    const [row] = await sql<{ failures: number; lockedUntil: Date | null }[]>`
      insert into login_attempts (key, failures, last_attempt) values (${key}, 1, now())
      on conflict (key) do update set
        failures = case
          when login_attempts.last_attempt < now() - interval '1 hour' then 1   -- forget stale failures
          else login_attempts.failures + 1 end,
        last_attempt = now()
      returning failures, locked_until as "lockedUntil"`;
    if (row.failures >= MAX_FAILED_ATTEMPTS) {
      const [locked] = await sql<{ lockedUntil: Date }[]>`
        update login_attempts set locked_until = now() + ${`${LOCK_MINUTES} minutes`}::interval, failures = 0
        where key = ${key} returning locked_until as "lockedUntil"`;
      lockedUntil = locked.lockedUntil;
    }
    remaining = Math.min(remaining, Math.max(0, MAX_FAILED_ATTEMPTS - row.failures));
  }
  return { remaining: lockedUntil ? 0 : remaining, lockedUntil };
}

export async function clearFailures(keys: string[]): Promise<void> {
  await db()`delete from login_attempts where key in ${db()(keys)}`;
}

/**
 * Full session check for server components / route handlers: verifies the JWT AND that its
 * token_version still matches the database (so password changes revoke old sessions).
 */
export async function getAdminFromCookies(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const claims = await verifySession(token);
  if (!claims) return null;
  const user = await findAdmin(claims.sub);
  if (!user || user.tokenVersion !== claims.ver) return null;
  return user;
}
