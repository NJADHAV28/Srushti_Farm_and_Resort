#!/usr/bin/env node
/**
 * Applies db/migrations/*.sql in order (tracked in schema_migrations), then optionally db/seed.sql.
 *   npm run db:migrate          # migrations only
 *   npm run db:seed             # migrations + seed data
 * Reads DATABASE_URL from the environment or .env.local / .env.
 * For Supabase use the *direct* or *session* connection string (port 5432) for migrations.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

for (const f of ['.env.local', '.env']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || process.env[m[1]] !== undefined) continue;
    let v = m[2];
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1); // quoted value: keep as-is
    else v = v.replace(/\s+#.*$/, ''); // unquoted: strip inline "# comment"
    process.env[m[1]] = v;
  }
}

// Same rule as lib/placeholder.ts: template values from .env.example don't count.
const isPlaceholder = (v) => !v || /<[^>]*>|x{6,}|yourname@|yourdomain|\.example\b|example\.com/i.test(v);
const pick = (...vals) => vals.find((v) => !isPlaceholder(v));
const url = pick(process.env.MIGRATION_DATABASE_URL, process.env.DATABASE_URL);
if (!url) {
  console.log(`
No DATABASE_URL set — that's fine for local development.

  The built-in database starts automatically with \`npm run dev\` (stored in .data/pglite),
  creates all tables and loads the sample rooms, gallery, menu and prices. Nothing to do here.

  To use Supabase instead (needed when you deploy to Vercel):
    1. Create a free project at https://supabase.com (region: Mumbai)
    2. Project → Connect → copy the "Session pooler" connection string (port 5432),
       replacing [YOUR-PASSWORD] with your database password
    3. Put it in .env.local as DATABASE_URL=… and run  npm run db:seed  again
`);
  process.exit(0);
}

const local = /localhost|127\.0\.0\.1/.test(url) || process.env.DB_SSL === 'false';
const sql = postgres(url, { max: 1, prepare: false, ssl: local ? false : 'require', onnotice: () => {} });

try {
  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  const dir = path.join(root, 'db', 'migrations');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name));
  for (const file of files) {
    if (done.has(file)) continue;
    process.stdout.write(`→ ${file} … `);
    await sql.begin(async (tx) => {
      await tx.unsafe(fs.readFileSync(path.join(dir, file), 'utf8'));
      await tx`insert into schema_migrations (name) values (${file})`;
    });
    console.log('applied');
  }
  if (process.argv.includes('--seed')) {
    process.stdout.write('→ seed.sql … ');
    await sql.unsafe(fs.readFileSync(path.join(root, 'db', 'seed.sql'), 'utf8'));
    // Re-apply translation updates so freshly seeded rows get their Marathi text (idempotent).
    await sql.unsafe(fs.readFileSync(path.join(dir, '002_marathi.sql'), 'utf8'));
    console.log('done');
  }
  console.log('Database is up to date.');
} catch (err) {
  console.error('\nMigration failed:', err.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
