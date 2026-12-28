import 'server-only';
import postgres from 'postgres';
import { getCloudflareContext } from '@opennextjs/cloudflare';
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
/** True when running inside Cloudflare Workers (workerd). */
export const onWorkers = typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

function create(): Sql {
  if (env.databaseUrl) {
    const options: postgres.Options<Record<string, postgres.PostgresType>> = {
      // Workers: a small client per request (sockets cannot be shared between requests).
      max: onWorkers ? 3 : Number(process.env.DB_POOL_MAX ?? 5),
      // Opening a connection takes over a second when the database is far away, so an always-running
      // server keeps it for 10 minutes; Workers and Vercel pause between requests and must let go sooner.
      idle_timeout: onWorkers ? 5 : process.env.VERCEL ? 20 : 600,
      connect_timeout: 10,
      // Wait at most 1 s before reconnecting (the driver's default grows to 20 s, which made pages hang).
      backoff: (retries: number) => Math.min(0.05 * 2 ** retries, 1),
      prepare: false,
      ssl: /localhost|127\.0\.0\.1/.test(env.databaseUrl) || process.env.DB_SSL === 'false' ? false : 'require',
      transform: { undefined: null },
      onnotice: () => {},
    };
    // One query at a time per connection (max_pipeline 0: supported by the driver, missing from its
    // typings). Otherwise the driver sends the next query while one is still running, and Supabase's
    // pooler (port 6543) never answers it: pages then hung for 10 s to minutes.
    const sql = postgres(env.databaseUrl, { ...options, ...({ max_pipeline: 0 } as object) });
    // Transactions do not work with that setting, so they get their own connections. Inside a
    // transaction always await one query before sending the next.
    const transactions = postgres(env.databaseUrl, { ...options, max: 2 });
    return Object.assign(sql, { begin: transactions.begin });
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

/**
 * Cloudflare Workers forbid using a socket opened by one request in another request
 * ("Cannot perform I/O on behalf of a different request"), so there the client is created per
 * request and shared only within it (keyed by the request's ExecutionContext).
 */
const perRequest = new WeakMap<object, Sql>();

function workersClient(): Sql {
  let ctx: object | undefined;
  try {
    ctx = getCloudflareContext().ctx as unknown as object;
  } catch {
    ctx = undefined;
  }
  if (!ctx) return create();
  let sql = perRequest.get(ctx);
  if (!sql) {
    sql = create();
    perRequest.set(ctx, sql);
  }
  return sql;
}

export function db(): Sql {
  if (!hasDb()) throw new Error('DATABASE_URL is not configured');
  if (onWorkers) return workersClient();
  if (!globalThis.__sfrSql) globalThis.__sfrSql = create();
  return globalThis.__sfrSql;
}

/** Postgres error codes we react to. */
export const PG = {
  exclusionViolation: '23P01',
  uniqueViolation: '23505',
  undefinedColumn: '42703',
  undefinedTable: '42P01',
} as const;

export function pgCode(err: unknown): string | undefined {
  return typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : undefined;
}
