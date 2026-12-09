#!/usr/bin/env node
/**
 * Prints a bcrypt hash for ADMIN_PASSWORD_HASH.
 *   npm run hash-password -- 'YourStrongPassword'
 * Paste the output into .env / Vercel env vars and REMOVE the plain ADMIN_PASSWORD.
 * Tip: in .env files wrap the hash in single quotes because it contains "$".
 */
import bcrypt from 'bcryptjs';

const pw = process.argv[2];
if (!pw) {
  console.error("Usage: npm run hash-password -- 'YourStrongPassword'");
  process.exit(1);
}
console.log(bcrypt.hashSync(pw, 12));
