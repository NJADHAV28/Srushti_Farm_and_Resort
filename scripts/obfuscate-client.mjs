#!/usr/bin/env node
/**
 * Build obfuscation — runs automatically after `next build` (see package.json "build").
 *
 * Obfuscates the browser JavaScript chunks that contain THIS site's own code (pages, booking
 * flow, admin console …). Large open-source vendor chunks (React, Framer Motion …) are left as
 * they are: they're public anyway and obfuscating them would only slow the site down.
 *
 * Server code is never sent to browsers, so it isn't touched. Source maps are disabled in
 * next.config.js. Set OBFUSCATE=0 to skip (e.g. when debugging a production build).
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import JavaScriptObfuscator from 'javascript-obfuscator';

if (process.env.OBFUSCATE === '0') {
  console.log('obfuscate-client: skipped (OBFUSCATE=0)');
  process.exit(0);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chunksDir = path.join(root, '.next', 'static', 'chunks');
const MARK = '/*sfr-obf*/';
const MAX_BYTES = 450 * 1024; // vendor bundles are bigger than this
// Strings that only appear in our own code.
const APP_MARKERS = ['/api/bookings', '/api/admin', '/api/availability', 'sfr-theme', 'Srushti', 'सृष्टी', 'booking-title', 'srushti'];

const TEXT_MARKERS = ['Kind words from our guests', 'आमच्या पाहुण्यांचे शब्द'];

const options = {
  compact: true,
  simplify: true,
  target: 'browser',
  identifierNamesGenerator: 'mangled-shuffled', // short random names (smaller than _0x… hex names)
  renameGlobals: false,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.35,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayIndexShift: true,
  stringArrayWrappersCount: 0,
  stringArrayWrappersType: 'variable',
  // Expensive / fragile transforms stay off to keep the site fast and correct.
  controlFlowFlattening: false,
  deadCodeInjection: false,
  selfDefending: false,
  debugProtection: false,
  disableConsoleOutput: false,
  numbersToExpressions: false,
  splitStrings: false,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
  sourceMap: false,
};

if (!fs.existsSync(chunksDir)) {
  console.error('obfuscate-client: .next/static/chunks not found — run `next build` first.');
  process.exit(1);
}

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.js')) files.push(p);
  }
})(chunksDir);

let done = 0;
let skippedVendor = 0;
let before = 0;
let after = 0;
const started = Date.now();
for (const file of files) {
  const code = fs.readFileSync(file, 'utf8');
  if (code.startsWith(MARK)) continue; // already obfuscated
  const isApp = APP_MARKERS.some((m) => code.includes(m));
  // Interface texts are readable on the page anyway; scrambling them only makes the site slower.
  const isTexts = TEXT_MARKERS.some((m) => code.includes(m)) && !code.includes('/api/');
  if (!isApp || isTexts || code.length > MAX_BYTES) {
    skippedVendor++;
    continue;
  }
  // Chunks are classic scripts sharing ONE global scope in the browser, so each file's top-level
  // helpers (string-array decoder etc.) must get a unique prefix — otherwise a later chunk
  // overwrites an earlier chunk's decoder and the page crashes.
  const prefix = 'o' + createHash('sha1').update(path.relative(chunksDir, file)).digest('hex').slice(0, 8) + '_';
  const out = JavaScriptObfuscator.obfuscate(code, { ...options, identifiersPrefix: prefix }).getObfuscatedCode();
  // Safety net: the result must still be valid JavaScript, otherwise keep the original.
  try {
    new vm.Script(out, { filename: path.basename(file) });
  } catch (err) {
    console.warn(`obfuscate-client: kept original ${path.relative(root, file)} (${err.message})`);
    continue;
  }
  fs.writeFileSync(file, MARK + out);
  before += code.length;
  after += out.length;
  done++;
}

console.log(
  `✓ Obfuscated ${done} app chunk(s) (${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB) in ${((Date.now() - started) / 1000).toFixed(1)}s; ` +
    `${skippedVendor} open-source vendor chunk(s) left minified.`,
);
