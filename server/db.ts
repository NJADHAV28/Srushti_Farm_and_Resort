import 'server-only';
import postgres from 'postgres';
import { env } from '@/server/env';
import { connectLocalDb, isBuildPhase, localDbConfig, localDbEnabled } from '@/server/local-db';

type Sql = ReturnType<typeof postgres>;

declare global {
   
  var __sfrSql: Sql | undefined;
}

/**
 * One pooled connection set per server instance (reused across hot reloads in dev).
 *  • DATABASE_URL set  → Supabase / any Postgres (prepare:false = works with Supabase's pooler).
 *  • DATABASE_URL empty → the built-in local database (see lib/local-db.ts), started on demand.
 */
function create(): Sql {
  if (env.databaseUrl) {
    return postgres(env.databaseUrl, {
      max: Number(process.env.DB_POOL_MAX ?? 5),
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
      ssl: /localhost|127\.0\.0\.1/.test(env.databaseUrl) || process.env.DB_SSL === 'false' ? false : 'require',
      transform: { undefined: null },
      onnotice: () => {},
    });
  }
  // `socket` is supported by postgres.js at runtime (src/connection.js) but missing from its typings.
  type LocalOptions = postgres.Options<Record<string, postgres.PostgresType>> & { socket: () => Promise<import('node:net').Socket> };
  const options: LocalOptions = {
    host: localDbConfig.host,
    port: localDbConfig.port,
    user: 'postgres',
    password: 'postgres',
    database: 'postgres',
    // PGlite is a single Postgres session: one connection keeps the extended-protocol messages of
    // concurrent queries from interleaving. Queries simply queue — plenty fast for local use.
    max: 1,
    idle_timeout: 0,
    connect_timeout: 30,
    prepare: false,
    ssl: false,
    transform: { undefined: null },
    onnotice: () => {},
    // Starts the embedded database before the first connection is opened.
    socket: () => connectLocalDb(),
  };
  return postgres(options as postgres.Options<Record<string, postgres.PostgresType>>) as unknown as Sql;
}

export function hasDb(): boolean {
  if (env.databaseUrl) return true;
  return localDbEnabled() && !isBuildPhase();
}

export function usingLocalDb(): boolean {
  return !env.databaseUrl && localDbEnabled();
}

export function db(): Sql {
  if (!hasDb()) throw new Error('DATABASE_URL is not configured');
  if (!globalThis.__sfrSql) globalThis.__sfrSql = create();
  return globalThis.__sfrSql;
}

/** Postgres error codes we react to. */
export const PG = {
  exclusionViolation: '23P01',
  uniqueViolation: '23505',
} as const;

export function pgCode(err: unknown): string | undefined {
  return typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : undefined;
}
