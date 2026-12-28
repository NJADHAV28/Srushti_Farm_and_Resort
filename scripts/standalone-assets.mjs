#!/usr/bin/env node
/**
 * After `next build`, when the build produced a self-contained server (`.next/standalone`, used by
 * Hostinger and for VPS hosting), copy the files that Next.js leaves out of it:
 *   public/        → .next/standalone/public          (photos, videos, logo, robots.txt…)
 *   .next/static/  → .next/standalone/.next/static    (page JS/CSS, already obfuscated)
 *   sharp + @img      → complete                          (Next.js forgets its native library files; without
 *                                                        them every photo is sent full-size and phones load slowly)
 * Does nothing for a normal build. Never copies .env files.
 */
import { spawnSync } from 'node:child_process';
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

const modules = path.join(root, 'node_modules');
for (const name of ['sharp', '@img']) copy(path.join(modules, name), path.join(standalone, 'node_modules', name));
const test = spawnSync(process.execPath, ['-e', "require('sharp')({create:{width:4,height:4,channels:3,background:'#fff'}}).webp().toBuffer().catch(()=>process.exit(1))"], { cwd: standalone });
if (test.status !== 0) console.warn('! The photo resizer (sharp) does not work here: photos will be sent full-size. Try deleting node_modules and running npm install again.');

// Next copies .env* files into the standalone folder; secrets belong in the host's settings instead.
for (const f of fs.readdirSync(standalone)) {
  if (/^\.env/.test(f)) fs.rmSync(path.join(standalone, f), { force: true });
}
console.log('✓ Standalone server ready in .next/standalone (public files and static assets copied).');
