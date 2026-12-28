#!/usr/bin/env node
/**
 * Makes `srushti-hostinger.zip` for Hostinger's "Upload your website files" option.
 * It contains exactly the files committed to git: no .env / .env.local (secrets), no .data
 * (local database), no node_modules or build folders. Hostinger installs and builds it itself.
 *
 *   npm run hostinger:zip
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'srushti-hostinger.zip');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });

const dirty = git('status', '--porcelain', '--untracked-files=no').trim();
if (dirty) {
  console.warn('\n⚠ You have changes that are not committed. The zip contains only committed files:');
  console.warn(dirty.split('\n').map((l) => '   ' + l).join('\n'));
  console.warn('  Commit them first (git add -A && git commit -m "…") if they should go live.\n');
}

fs.rmSync(out, { force: true });
git('archive', '--format=zip', '-o', out, 'HEAD');
const mb = (fs.statSync(out).size / 1048576).toFixed(1);
console.log(`✓ ${path.basename(out)} (${mb} MB) — upload it in hPanel → Websites → Add website → Node.js app → Upload files.`);
console.log('  Secrets are NOT inside: set them in hPanel → Environment variables (see DEPLOY-HOSTINGER.md).');
