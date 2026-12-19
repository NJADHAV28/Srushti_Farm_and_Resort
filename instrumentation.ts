/**
 * Runs once when the Next.js server starts. In local mode (no DATABASE_URL) the built-in database
 * is started right away, so the first page view / availability check doesn't wait for it.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  const { localDbEnabled, ensureLocalDb } = await import('@/server/local-db');
  if (localDbEnabled()) {
    ensureLocalDb().catch((err) => console.error('[local-db] warm-up failed:', err));
  }
}
