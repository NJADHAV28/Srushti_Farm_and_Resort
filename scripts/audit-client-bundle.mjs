#!/usr/bin/env node
/**
 * Backend-isolation check — runs automatically after `next build` (see package.json "build").
 * Scans every JavaScript/CSS/JSON file that is shipped to browsers (.next/static) and FAILS the
 * build if it contains backend code, secret variable names, the hidden admin path, or the actual
 * value of any secret from the environment / .env files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const staticDir = path.join(root, '.next', 'static');
if (!fs.existsSync(staticDir)) {
  console.error('audit-client-bundle: .next/static not found — run `next build` first.');
  process.exit(1);
}

// Load .env files without overriding real environment variables (same rules as Next).
const env = { ...process.env };
for (const f of ['.env.production.local', '.env.local', '.env.production', '.env']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || env[m[1]] !== undefined) continue;
    let v = m[2];
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    env[m[1]] = v;
  }
}

/** Code that only exists in the backend. */
const BACKEND_MARKERS = [
  'pg_advisory_xact_lock', 'insert into bookings', 'password_hash', 'from blocked_dates', 'token_version',
  'bcryptjs', '@electric-sql/pglite', 'server-only', 'createSignedUploadUrl', 'api.resend.com',
  'SUPABASE_SERVICE_ROLE_KEY', 'JWT_SECRET', 'DATABASE_URL', 'ADMIN_PASSWORD', 'WHATSAPP_CLOUD_TOKEN',
  'api.callmebot.com', 'graph.facebook.com',
  // (RESEND_API_KEY / CALLMEBOT_API_KEY names appear in the admin setup instructions on purpose;
  //  their VALUES are still checked below.)
];

/** Actual secret values (only if set and long enough to be meaningful). */
const SECRET_KEYS = ['JWT_SECRET', 'ADMIN_PASSWORD', 'ADMIN_PASSWORD_HASH', 'SUPABASE_SERVICE_ROLE_KEY', 'DATABASE_URL', 'MIGRATION_DATABASE_URL', 'RESEND_API_KEY', 'CALLMEBOT_API_KEY', 'WHATSAPP_CLOUD_TOKEN'];
const secretValues = SECRET_KEYS.map((k) => [k, (env[k] || '').trim()]).filter(([, v]) => v.length >= 8 && !/[<>]/.test(v));

const adminPath = '/' + (env.ADMIN_PATH || 'srushti-admin').replace(/^\/+|\/+$/g, '');

const findings = [];
let files = 0;
let bytes = 0;
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(js|mjs|css|json|map|txt)$/.test(entry.name)) {
      const text = fs.readFileSync(p, 'utf8');
      files++;
      bytes += text.length;
      const rel = path.relative(root, p);
      if (entry.name.endsWith('.map')) findings.push(`${rel}: source map shipped to the browser`);
      for (const m of BACKEND_MARKERS) if (text.includes(m)) findings.push(`${rel}: backend marker "${m}"`);
      for (const [k, v] of secretValues) if (text.includes(v)) findings.push(`${rel}: value of ${k}`);
      if (text.includes(`"${adminPath}"`) || text.includes(`'${adminPath}'`) || text.includes(`${adminPath}/`)) {
        findings.push(`${rel}: hidden admin path "${adminPath}"`);
      }
    }
  }
})(staticDir);

if (findings.length) {
  console.error(`\n✖ Backend isolation check FAILED — ${findings.length} problem(s) in browser bundles:`);
  for (const f of findings.slice(0, 50)) console.error('  - ' + f);
  process.exit(1);
}
console.log(`✓ Backend isolation check passed — ${files} browser files (${(bytes / 1048576).toFixed(1)} MB) contain no backend code, secrets, source maps or admin path.`);
