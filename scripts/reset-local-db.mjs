#!/usr/bin/env node
/** Deletes the built-in local database (.data/pglite). Stop `npm run dev` first. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.data', 'pglite');
if (!fs.existsSync(dir)) {
  console.log('No local database to reset.');
} else {
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('Local database deleted. It will be recreated with fresh sample data on the next `npm run dev`.');
}
