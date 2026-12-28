/**
 * Runs once when the Next.js server starts. In local mode (no DATABASE_URL) the built-in database
 * is started right away, so the first page view / availability check doesn't wait for it.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  if (process.env.DATABASE_URL?.trim() && process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
    // Connect now (over a second when the database is far away) so the first visitor doesn't wait for it.
    const { db, hasDb, onWorkers } = await import('@/server/db');
    if (!onWorkers && hasDb()) db()`select 1`.catch((err: Error) => console.error('[db] warm-up failed:', err.message));
  }
  const { localDbEnabled, ensureLocalDb } = await import('@/server/local-db');
  if (localDbEnabled()) {
    ensureLocalDb().catch((err) => console.error('[local-db] warm-up failed:', err));
  }
}
