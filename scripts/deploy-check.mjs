#!/usr/bin/env node
/**
 * Is everything ready to go live? `npm run deploy:check`
 *
 * Reads .env.local (or .env.production.local) the way the live site does and checks settings, database,
 * photo storage and the committed code. Changes nothing and never prints a secret value.
 * Exit code 1 while something still blocks going live.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nextEnv from '@next/env';
import postgres from 'postgres';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
nextEnv.loadEnvConfig(root, false, { info() {}, error() {} });
const isPlaceholder = (v) => !v || /<[^>]*>|x{6,}|yourname@|yourdomain|\.example\b|example\.com|\[YOUR-PASSWORD\]/i.test(v);
const get = (k) => (isPlaceholder(process.env[k]) ? '' : process.env[k].trim());

let blocking = 0;
let advice = 0;
const ok = (t) => console.log(`  ✓ ${t}`);
const fix = (t) => (blocking++, console.log(`  ✗ ${t}`));
const tip = (t) => (advice++, console.log(`  ! ${t}`));

console.log('\nSettings');
const site = get('NEXT_PUBLIC_SITE_URL');
let siteHost = '';
try {
  const u = new URL(site);
  siteHost = u.hostname;
  if (u.protocol !== 'https:' || /^(localhost|127\.|10\.|192\.168\.)/.test(siteHost)) fix('NEXT_PUBLIC_SITE_URL must be your public https:// address.');
  else if (u.pathname !== '/' || u.search) fix('NEXT_PUBLIC_SITE_URL must be only the address, like https://yourfarm.in (nothing after it).');
  else ok(`Website address: ${u.origin}`);
} catch {
  fix('NEXT_PUBLIC_SITE_URL is missing or still the sample. Set your real address, e.g. https://yourfarm.in');
}
if (get('JWT_SECRET').length >= 32) ok('JWT_SECRET');
else fix('JWT_SECRET needs at least 32 random characters.');
const adminPath = get('ADMIN_PATH').replace(/^\/+|\/+$/g, '');
if (adminPath.length >= 16 && adminPath !== 'srushti-admin' && /^[A-Za-z0-9._~-]+$/.test(adminPath)) ok('ADMIN_PATH');
else fix('ADMIN_PATH needs 16 or more letters, numbers or dashes; otherwise the admin panel is switched off.');
const hash = get('ADMIN_PASSWORD_HASH').replace(/\\\$/g, '$').replace(/^'(.*)'$/, '$1');
if (hash && !/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(hash)) fix('ADMIN_PASSWORD_HASH is damaged. Create it again: npm run hash-password -- "YourPassword"');

console.log('\nDatabase');
const url = get('DATABASE_URL');
let upiSaved = false;
if (!url) fix('DATABASE_URL is missing: hosts cannot use the built-in local database.');
else {
  const local = /localhost|127\.0\.0\.1/.test(url) || process.env.DB_SSL === 'false';
  const sql = postgres(url, { max: 1, prepare: false, ssl: local ? false : 'require', connect_timeout: 10, onnotice: () => {} });
  try {
    const started = Date.now();
    const [me] = await sql`select current_user as name`;
    ok(`Connected (${Date.now() - started} ms)`);
    const files = fs.readdirSync(path.join(root, 'db', 'migrations')).filter((f) => f.endsWith('.sql'));
    const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name));
    const missing = files.filter((f) => !done.has(f));
    if (missing.length) fix(`Database is older than the code (${missing.join(', ')}). Run: npm run db:migrate`);
    else ok(`Tables are up to date (${files.length} migrations)`);
    if (me.name === 'srushti_app') ok('Uses the limited database account');
    else tip('The website uses the full-power database account. Run once: npm run db:limit');
    const [admins] = await sql`select count(*)::int as n from admin_users`;
    if (admins.n) {
      ok('Admin account exists');
      if (get('ADMIN_PASSWORD')) tip('ADMIN_PASSWORD is no longer needed: delete it from .env.local and do not copy it to the host.');
    } else if (get('ADMIN_USERNAME') && (hash || get('ADMIN_PASSWORD'))) ok('Admin account will be created at the first login');
    else fix('No admin account yet: set ADMIN_USERNAME and ADMIN_PASSWORD_HASH.');
    const [upi] = await sql`select value->>'upiId' as id from settings where key = 'upi'`;
    upiSaved = Boolean(upi?.id);
  } catch (err) {
    fix(`Database problem: ${err.code === 'CONNECT_TIMEOUT' ? 'no answer within 10 seconds' : err.message}`);
  } finally {
    await sql.end({ timeout: 2 }).catch(() => {});
  }
}

console.log('\nBooking payments and alerts');
if (upiSaved) ok('UPI ID saved in the admin panel');
else if (get('UPI_ID')) ok('UPI_ID');
else fix('No UPI ID: guests cannot pay the advance. Set it in Admin → Prices & info.');
if (get('RESEND_API_KEY')) {
  ok('Email key (Resend)');
  if (!get('EMAIL_FROM') || /resend\.dev/.test(get('EMAIL_FROM'))) tip('EMAIL_FROM has no address of your own domain: guests will not get confirmation emails, only you will.');
} else tip('RESEND_API_KEY is missing: no emails are sent.');
if (get('CALLMEBOT_API_KEY') || get('WHATSAPP_CLOUD_TOKEN')) ok('WhatsApp alerts');
else tip('CALLMEBOT_API_KEY is missing: you will not get booking alerts on WhatsApp.');

console.log('\nPhoto uploads from the admin panel');
const supabase = get('NEXT_PUBLIC_SUPABASE_URL').replace(/^(https?:\/\/[^/]+).*$/, '$1');
const key = get('SUPABASE_SERVICE_ROLE_KEY');
const bucket = get('SUPABASE_STORAGE_BUCKET') || 'media';
if (!supabase || !key) tip('Not set up (optional): NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
else {
  try {
    const res = await fetch(`${supabase}/storage/v1/bucket/${encodeURIComponent(bucket)}`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(10_000) });
    const info = await res.json().catch(() => ({}));
    if (res.ok && info.public) ok(`Storage bucket "${bucket}"`);
    else if (res.ok) tip(`Storage bucket "${bucket}" is private, so uploaded photos will not show. Make it public in Supabase → Storage.`);
    else tip(`Storage bucket "${bucket}" cannot be opened (${info.message || res.status}). Create a public bucket with this name in Supabase → Storage.`);
  } catch {
    tip('Supabase Storage did not answer.');
  }
}

console.log('\nCode');
if (Number(process.versions.node.split('.')[0]) >= 20) ok(`Node ${process.versions.node}`);
else fix('Use Node 20 or newer (22 recommended).');
try {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const secret = git('ls-files').split('\n').filter((f) => /(^|\/)(\.env(?!\.example$)|\.dev\.vars|\.data\/)/.test(f));
  if (secret.length) fix(`Secret files are in git: ${secret.join(', ')}. Remove them (git rm --cached …) and change those passwords.`);
  else ok('No secret files in git');
  if (git('status', '--porcelain')) tip('Some changes are not committed, so they will not be in the zip or on GitHub.');
  else ok('Everything is committed');
} catch {
  tip('This folder is not a git repository, so the code could not be checked.');
}

console.log(blocking ? `\nNot ready: ${blocking} to fix (✗)${advice ? `, ${advice} recommended (!)` : ''}.\n` : `\nReady to go live${advice ? `, with ${advice} recommendation${advice > 1 ? 's' : ''} (!)` : ''}.\n`);
process.exitCode = blocking ? 1 : 0;
