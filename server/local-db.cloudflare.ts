import 'server-only';
import type net from 'node:net';

/**
 * Cloudflare Workers build of server/local-db.ts (swapped in by next.config.js when
 * SFR_TARGET=cloudflare). The built-in PGlite database cannot run on Workers, so the live site
 * always uses DATABASE_URL (Supabase). Keeping PGlite out also keeps the Worker small.
 */
export function localDbEnabled(): boolean {
  return false;
}

export function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build';
}

export const localDbConfig = { host: '127.0.0.1', port: 0 };

export function ensureLocalDb(): Promise<void> {
  return Promise.reject(new Error('The built-in local database is not available on Cloudflare. Set DATABASE_URL.'));
}

export async function connectLocalDb(): Promise<net.Socket> {
  throw new Error('The built-in local database is not available on Cloudflare. Set DATABASE_URL.');
}
