import 'server-only';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { realEnv } from '@/lib/placeholder';

/**
 * Built-in local database for development.
 *
 * When DATABASE_URL is empty (and we're not on Vercel), an embedded PostgreSQL (PGlite) is
 * started inside the Next.js server, stored in ./.data/pglite, migrated and seeded
 * automatically, and exposed on 127.0.0.1:LOCAL_DB_PORT so the regular `postgres` driver and
 * every API works exactly as in production. Set DATABASE_URL to switch to Supabase.
 */
const PORT = Number(process.env.LOCAL_DB_PORT || 54329);
const HOST = '127.0.0.1';
const ROOT = /*turbopackIgnore: true*/ process.cwd(); // runtime folder; not a build-time file reference

export function localDbEnabled(): boolean {
  return !realEnv(process.env.DATABASE_URL) && !process.env.VERCEL && process.env.LOCAL_DB !== 'off';
}

/** No database work during `next build` in local mode (pages fall back to built-in content). */
export function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build';
}

export const localDbConfig = { host: HOST, port: PORT };

declare global {
   
  var __sfrLocalDb: Promise<void> | undefined;
}

function portInUse(): Promise<boolean> {
  return new Promise((resolve) => {
    const s = net.connect({ host: HOST, port: PORT });
    s.once('connect', () => {
      s.destroy();
      resolve(true);
    });
    s.once('error', () => resolve(false));
    s.setTimeout(800, () => {
      s.destroy();
      resolve(false);
    });
  });
}

type PGliteLike = { exec: (sql: string) => Promise<unknown>; query: <T>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }> };

async function migrate(db: PGliteLike) {
  const dir = path.join(/*turbopackIgnore: true*/ ROOT, 'db', 'migrations');
  await db.exec(`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`);
  const done = new Set((await db.query<{ name: string }>('select name from schema_migrations')).rows.map((r) => r.name));
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(file)) continue;
    await db.exec(`begin;\n${fs.readFileSync(path.join(dir, file), 'utf8')}\ninsert into schema_migrations (name) values ('${file.replace(/'/g, "''")}');\ncommit;`);
    console.log(`[local-db] applied ${file}`);
  }
  const { rows } = await db.query<{ n: number }>('select count(*)::int as n from rooms');
  if (!rows[0]?.n) {
    await db.exec(fs.readFileSync(path.join(/*turbopackIgnore: true*/ ROOT, 'db', 'seed.sql'), 'utf8'));
    await db.exec(fs.readFileSync(path.join(dir, '002_marathi.sql'), 'utf8'));
    console.log('[local-db] seeded sample data (rooms, gallery, menu, prices)');
  }
}

async function start(): Promise<void> {
  if (await portInUse()) return; // already running in this machine (e.g. another dev server)

  const { PGlite } = await import('@electric-sql/pglite');
  const { btree_gist } = await import('@electric-sql/pglite/contrib/btree_gist');
  const { PGLiteSocketServer } = await import('@electric-sql/pglite-socket');

  const dataDir = process.env.LOCAL_DB_DIR ? path.resolve(/*turbopackIgnore: true*/ ROOT, process.env.LOCAL_DB_DIR) : path.join(/*turbopackIgnore: true*/ ROOT, '.data', 'pglite');
  fs.mkdirSync(dataDir, { recursive: true });
  const db = await PGlite.create({ dataDir, extensions: { btree_gist } });
  await migrate(db as unknown as PGliteLike);

  const server = new PGLiteSocketServer({ db, host: HOST, port: PORT, maxConnections: 32 });
  await server.start();
  console.log(`[local-db] built-in database ready on ${HOST}:${PORT} (data in .data/pglite). Set DATABASE_URL to use Supabase instead.`);

  const stop = async () => {
    try {
      await server.stop();
      await db.close();
    } catch {}
  };
  process.once('SIGINT', () => void stop().then(() => process.exit(0)));
  process.once('SIGTERM', () => void stop().then(() => process.exit(0)));
}

/** Starts the built-in database once per server process. */
export function ensureLocalDb(): Promise<void> {
  if (!globalThis.__sfrLocalDb) {
    globalThis.__sfrLocalDb = start().catch((err) => {
      globalThis.__sfrLocalDb = undefined; // allow a retry on the next request
      console.error('[local-db] failed to start:', err);
      throw err;
    });
  }
  return globalThis.__sfrLocalDb;
}

/** Opens a TCP socket to the built-in database, starting it first if needed (used by the postgres driver). */
export async function connectLocalDb(): Promise<net.Socket> {
  await ensureLocalDb();
  return net.connect({ host: HOST, port: PORT });
}
