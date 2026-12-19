#!/usr/bin/env node
/**
 * Uploads the server-side settings to Cloudflare as encrypted Worker secrets: `npm run cf:secrets`
 *
 * Reads them from .env.local (or the file given: `npm run cf:secrets -- .env.production.local`),
 * skips empty values and template placeholders, prints only the NAMES it uploads, and sends the
 * values to `wrangler secret bulk` through stdin (never on the command line).
 *
 * NEXT_PUBLIC_* values are not secrets: they are built into the pages at build time.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.resolve(root, process.argv[2] || '.env.local');
if (!fs.existsSync(file)) {
  console.error(`File not found: ${file}`);
  process.exit(1);
}

// Everything the server reads at runtime (see server/env.ts, server/auth/*, proxy.ts).
const NAMES = [
  'DATABASE_URL', 'JWT_SECRET',
  'ADMIN_USERNAME', 'ADMIN_PASSWORD_HASH', 'ADMIN_PASSWORD', 'ADMIN_PATH',
  'UPI_ID', 'UPI_PAYEE_NAME', 'BOOKING_HOLD_MINUTES',
  'CALLMEBOT_API_KEY', 'OWNER_WHATSAPP_NUMBER', 'WHATSAPP_PROVIDER', 'WHATSAPP_CLOUD_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID',
  'WHATSAPP_TEMPLATE_NAME', 'WHATSAPP_TEMPLATE_LANG',
  'RESEND_API_KEY', 'EMAIL_FROM', 'OWNER_NOTIFY_EMAIL',
  'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_STORAGE_BUCKET',
];
const isPlaceholder = (v) => !v || /<[^>]*>|x{6,}|yourname@|yourdomain|\.example\b|example\.com|\[YOUR-PASSWORD\]/i.test(v);

const vals = {};
for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
  if (!m || !NAMES.includes(m[1])) continue;
  let v = m[2];
  if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
  else v = v.replace(/\s+#.*$/, '');
  if (!isPlaceholder(v)) vals[m[1]] = v;
}

const missing = ['DATABASE_URL', 'JWT_SECRET', 'ADMIN_PATH'].filter((k) => !vals[k]);
if (missing.length) {
  console.error(`\nRequired for the live site but missing in ${path.basename(file)}: ${missing.join(', ')}\nSee DEPLOY-CLOUDFLARE.md, step 2.\n`);
  process.exit(1);
}
if (vals.ADMIN_PASSWORD && vals.ADMIN_PASSWORD_HASH) delete vals.ADMIN_PASSWORD; // never upload both

console.log(`Uploading ${Object.keys(vals).length} secrets: ${Object.keys(vals).join(', ')}`);
const wrangler = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const r = spawnSync(process.execPath, [wrangler, 'secret', 'bulk'], { input: JSON.stringify(vals), stdio: ['pipe', 'inherit', 'inherit'], cwd: root });
process.exit(r.status ?? 1);
