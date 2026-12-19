#!/usr/bin/env node
/**
 * Builds the site for Cloudflare Workers: `npm run cf:build`
 *
 *  • SFR_TARGET=cloudflare → next.config.js leaves the built-in local database out of the Worker
 *  • runs the normal `npm run build` (Next build + bundle audit + obfuscation) through OpenNext
 *  • keeps secrets OUT of the Worker code: the .env files are set aside during the build (OpenNext
 *    would otherwise copy every value into the bundle) and only NEXT_PUBLIC_* values are passed in.
 *    The live site reads its secrets from Cloudflare (`npm run cf:secrets`).
 *  • refuses to build while NEXT_PUBLIC_SITE_URL is missing or still localhost
 *
 * Extra arguments are passed to `opennextjs-cloudflare` (e.g. `npm run cf:build -- deploy`).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Same .env parsing as scripts/migrate.mjs (process.env wins).
const fileEnv = {};
for (const f of ['.env.production.local', '.env.local', '.env.production', '.env']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || m[1] in fileEnv) continue;
    let v = m[2];
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    fileEnv[m[1]] = v;
  }
}
const get = (k) => process.env[k] ?? fileEnv[k] ?? '';
const isPlaceholder = (v) => !v || /<[^>]*>|x{6,}|yourname@|yourdomain|\.example\b|example\.com|\[YOUR-PASSWORD\]/i.test(v);

const problems = [];
if (isPlaceholder(get('NEXT_PUBLIC_SITE_URL')) || /localhost/.test(get('NEXT_PUBLIC_SITE_URL')))
  problems.push('NEXT_PUBLIC_SITE_URL must be your real address, e.g. https://srushti-farm-resort.<you>.workers.dev or https://www.yourdomain.com');
if (problems.length && !process.argv.includes('--force')) {
  console.error('\nCannot build for Cloudflare yet:\n  • ' + problems.join('\n  • ') + '\n\nFix these in .env.local (or .env.production.local), then run again.\n');
  process.exit(1);
}

const args = process.argv.slice(2).filter((a) => a !== '--force');
const cmd = args.length ? args : ['build'];
// Run the CLI's JS entry with this Node (works with spaces in the folder path, on every OS).
const cli = path.join(root, 'node_modules', '@opennextjs', 'cloudflare', 'dist', 'cli', 'index.js');

// ── Set the .env files aside while building (always restored, also after a crash) ──
const ENV_FILES = ['.env', '.env.local', '.env.production', '.env.production.local'];
const HIDDEN = '.cf-build-hidden';
const restore = () => {
  for (const f of ENV_FILES) {
    const hidden = path.join(root, f + HIDDEN);
    if (fs.existsSync(hidden) && !fs.existsSync(path.join(root, f))) fs.renameSync(hidden, path.join(root, f));
  }
};
restore(); // a previous run that was interrupted
const publicEnv = {};
for (const [k, v] of Object.entries({ ...fileEnv, ...process.env })) if (k.startsWith('NEXT_PUBLIC_') && !isPlaceholder(v)) publicEnv[k] = v;
const buildEnv = { ...process.env, ...publicEnv, SFR_TARGET: 'cloudflare' };
for (const k of Object.keys(buildEnv)) if (!k.startsWith('NEXT_PUBLIC_') && k in fileEnv && process.env[k] === undefined) delete buildEnv[k];
// Server-only values passed in by the caller's shell (not from the files) are dropped too.
for (const k of ['DATABASE_URL', 'JWT_SECRET', 'ADMIN_USERNAME', 'ADMIN_PASSWORD', 'ADMIN_PASSWORD_HASH', 'ADMIN_PATH', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY', 'CALLMEBOT_API_KEY', 'WHATSAPP_CLOUD_TOKEN', 'UPI_ID']) delete buildEnv[k];

let r;
try {
  for (const f of ENV_FILES) if (fs.existsSync(path.join(root, f))) fs.renameSync(path.join(root, f), path.join(root, f + HIDDEN));
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { restore(); process.exit(130); });
  r = spawnSync(process.execPath, [cli, 'build'], { stdio: 'inherit', cwd: root, env: buildEnv });
  if (r.status === 0 && cmd[0] !== 'build') r = spawnSync(process.execPath, [cli, ...cmd], { stdio: 'inherit', cwd: root, env: buildEnv });
} finally {
  restore();
}
process.exit(r.status ?? 1);
