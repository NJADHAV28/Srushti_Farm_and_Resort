/**
 * Values copied straight from .env.example (e.g. "postgres://postgres.<project-ref>…",
 * "rzp_test_xxxxxxxx", "yourname@okhdfcbank") must never be used as real configuration.
 * Safe to import anywhere (server, edge middleware, client).
 */
export function isPlaceholder(v: string | undefined | null): boolean {
  if (!v) return true;
  const s = v.trim();
  if (!s) return true;
  return /<[^>]*>|x{6,}|yourname@|yourdomain|\.example\b|example\.com/i.test(s);
}

/** Returns the env value, or '' when it is missing or still a template placeholder. */
export function realEnv(v: string | undefined | null): string {
  return isPlaceholder(v) ? '' : (v as string).trim();
}

/** Public site URL without trailing slash (falls back to localhost during setup). */
export function siteUrl(): string {
  return (realEnv(process.env.NEXT_PUBLIC_SITE_URL) || 'http://localhost:3000').replace(/\/$/, '');
}
