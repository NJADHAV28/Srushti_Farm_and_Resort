#!/usr/bin/env node
/**
 * After `next build`, when the build produced a self-contained server (`.next/standalone`, used by
 * Hostinger and for VPS hosting), copy the files that Next.js leaves out of it:
 *   public/        → .next/standalone/public          (photos, videos, logo, robots.txt…)
 *   .next/static/  → .next/standalone/.next/static    (page JS/CSS, already obfuscated)
 * Does nothing for a normal build. Never copies .env files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const standalone = path.join(root, '.next', 'standalone');

if (!fs.existsSync(path.join(standalone, 'server.js'))) process.exit(0);

const copy = (from, to) => {
  if (!fs.existsSync(from)) return;
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
};
copy(path.join(root, 'public'), path.join(standalone, 'public'));
copy(path.join(root, '.next', 'static'), path.join(standalone, '.next', 'static'));

// Next copies .env* files into the standalone folder; secrets belong in the host's settings instead.
for (const f of fs.readdirSync(standalone)) {
  if (/^\.env/.test(f)) fs.rmSync(path.join(standalone, f), { force: true });
}
console.log('✓ Standalone server ready in .next/standalone (public files and static assets copied).');
