#!/usr/bin/env node
/**
 * Prints a bcrypt hash for ADMIN_PASSWORD_HASH.
 *   npm run hash-password -- 'YourStrongPassword'
 * Paste the matching line and REMOVE the plain ADMIN_PASSWORD. In .env files every $ needs a \ before it:
 * Next.js otherwise treats $… as a variable (even inside quotes) and the hash ends up empty.
 */
import bcrypt from 'bcryptjs';

const pw = process.argv[2];
if (!pw) {
  console.error("Usage: npm run hash-password -- 'YourStrongPassword'");
  process.exit(1);
}
const hash = bcrypt.hashSync(pw, 12);
console.log(`
For .env.local (paste the whole line):
ADMIN_PASSWORD_HASH=${hash.replace(/\$/g, '\\$')}

For a hosting panel (Hostinger, Vercel, Cloudflare), value only:
${hash}
`);
