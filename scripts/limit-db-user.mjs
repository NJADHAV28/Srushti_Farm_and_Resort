#!/usr/bin/env node
/**
 * Makes the website use a limited database account: `npm run db:limit` (safe to repeat)
 *
 *  1. As the owner, creates / updates the `srushti_app` account from db/roles.sql with a new random password.
 *     It can read and write rows, but cannot change tables or delete bookings.
 *  2. Tests that the new account really works.
 *  3. Only then changes .env.local: DATABASE_URL → the limited account, and MIGRATION_DATABASE_URL → the
 *     owner (for `npm run db:migrate`). The previous file is kept as .env.local.before-limit.
 *
 * A live site needs the new DATABASE_URL too: repeating this changes the password.
 */
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, '.env.local');
const fail = (t) => {
  console.error(`\n${t}\n`);
  process.exit(1);
};
if (!fs.existsSync(file)) fail('.env.local not found.');
const text = fs.readFileSync(file, 'utf8');
const read = (k) => {
  const v = new RegExp(`^[ \\t]*${k}[ \\t]*=[ \\t]*(.*?)[ \\t]*\\r?$`, 'm').exec(text)?.[1] ?? '';
  return /^(['"]).*\1$/.test(v) ? v.slice(1, -1) : v.replace(/\s+#.*$/, '');
};
const usable = (v) => v && !/<[^>]*>|\[YOUR-PASSWORD\]|\.example\b|example\.com/i.test(v);
const userOf = (v) => decodeURIComponent(new URL(v).username);
const ownerUrl = [read('MIGRATION_DATABASE_URL'), read('DATABASE_URL')].find((v) => usable(v) && !userOf(v).startsWith('srushti_app'));
if (!ownerUrl) fail('No owner connection found. Put the Supabase connection string (user postgres…) in MIGRATION_DATABASE_URL.');

const options = { max: 1, prepare: false, ssl: /localhost|127\.0\.0\.1/.test(ownerUrl) ? false : 'require', connect_timeout: 15, onnotice: () => {} };
const password = randomBytes(24).toString('hex');
// Supabase's pooler expects "<role>.<project>" as the user name.
const app = new URL(usable(read('DATABASE_URL')) ? read('DATABASE_URL') : ownerUrl);
app.username = userOf(ownerUrl).replace(/^[^.]+/, 'srushti_app');
app.password = password;

const owner = postgres(ownerUrl, options);
try {
  const roles = fs.readFileSync(path.join(root, 'db', 'roles.sql'), 'utf8').replaceAll(':app_password', `'${password}'`);
  await owner.begin((tx) => tx.unsafe(roles));
} catch (err) {
  await owner.end({ timeout: 2 }).catch(() => {});
  fail(`Could not create the account: ${err.message}\nNothing was changed.`);
}
await owner.end({ timeout: 2 }).catch(() => {});
console.log('✓ Limited account created');

let problem = '';
for (let i = 0; i < 6; i++) {
  const sql = postgres(app.href, options);
  try {
    await sql`select key from settings limit 1`;
    await sql`select id from bookings limit 1`;
    problem = '';
  } catch (err) {
    problem = err.message;
  }
  await sql.end({ timeout: 2 }).catch(() => {});
  if (!problem) break;
  await new Promise((r) => setTimeout(r, 5000)); // the pooler can need a moment to learn the new password
}
if (problem) fail(`The new account could not sign in (${problem}). .env.local was not changed, so your website keeps working as before.`);
console.log('✓ It can sign in and read the tables');

const set = (t, k, v) => {
  const line = new RegExp(`^[ \\t]*${k}[ \\t]*=.*?(\\r?)$`, 'm');
  return line.test(t) ? t.replace(line, (_, cr) => `${k}=${v}${cr}`) : `${t.replace(/\s*$/, '')}\n${k}=${v}\n`;
};
fs.writeFileSync(`${file}.before-limit`, text);
fs.writeFileSync(file, set(set(text, 'MIGRATION_DATABASE_URL', ownerUrl), 'DATABASE_URL', app.href));
console.log('✓ .env.local updated (the old one is kept as .env.local.before-limit; delete it once the site works)');
console.log('\nRestart the website. If it is already live, copy the new DATABASE_URL to your host as well.\n');
