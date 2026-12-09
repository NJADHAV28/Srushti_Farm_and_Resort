import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from './server/auth/session';
import { siteUrl as siteUrlFromEnv } from './lib/placeholder';

/**
 * Next.js 16 proxy (formerly middleware).
 *
 * 1. Hidden admin panel — the public URL comes from ADMIN_PATH at runtime (default "srushti-admin"),
 *    is rewritten to the internal /sfr-console route, and is never in any bundle/sitemap/robots.txt.
 *    Requesting /sfr-console directly returns 404.
 * 2. /api/admin/* requires a valid session JWT (handlers re-check it against the DB) and
 *    state-changing requests must come from our own origin (CSRF defence).
 * 3. Languages — English at "/", Marathi at "/mr". Unprefixed pages are internally rewritten to
 *    /en/…; "/en/…" URLs redirect to the clean unprefixed URL. The last chosen language is
 *    remembered in the `lang` cookie (set by the language toggle).
 */
const INTERNAL = '/sfr-console';
const NOINDEX = { 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Cache-Control': 'no-store' };
const MAX_BODY_BYTES = 64 * 1024;

function adminPath() {
  return '/' + (process.env.ADMIN_PATH || 'srushti-admin').replace(/^\/+|\/+$/g, '');
}

function notFound(req: NextRequest) {
  return NextResponse.rewrite(new URL('/en/__not-found', req.url), { status: 404 });
}

function sameOrigin(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (!origin) return req.method === 'GET' || req.method === 'HEAD';
  return origin === req.nextUrl.origin || origin === siteUrlFromEnv();
}

function withNoindex(res: NextResponse) {
  Object.entries(NOINDEX).forEach(([k, v]) => res.headers.set(k, v));
  return res;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const secretPath = adminPath();

  // ── Admin ────────────────────────────────────────────────────────
  if (pathname === INTERNAL || pathname.startsWith(INTERNAL + '/')) return notFound(req);

  if (pathname === secretPath || pathname.startsWith(secretPath + '/')) {
    const url = req.nextUrl.clone();
    url.pathname = INTERNAL + pathname.slice(secretPath.length);
    return withNoindex(NextResponse.rewrite(url));
  }

  // ── API isolation (every /api route) ───────────────────────────────
  if (pathname.startsWith('/api/')) {
    const write = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (!['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      return NextResponse.json({ error: 'Method not allowed' }, { status: 405, headers: NOINDEX });
    }
    // Only our own pages may call the API to change anything (no cross-site POSTs, no CORS).
    if (write && !sameOrigin(req)) {
      return NextResponse.json({ error: 'Bad origin' }, { status: 403, headers: NOINDEX });
    }
    // Small JSON bodies only — uploads go straight to storage via signed URLs.
    const len = Number(req.headers.get('content-length') || 0);
    if (write && len > MAX_BODY_BYTES) {
      return NextResponse.json({ error: 'Request too large' }, { status: 413, headers: NOINDEX });
    }
    if (write && len > 0 && !(req.headers.get('content-type') || '').includes('application/json')) {
      return NextResponse.json({ error: 'Unsupported content type' }, { status: 415, headers: NOINDEX });
    }
    if (pathname.startsWith('/api/admin') && pathname !== '/api/admin/login') {
      const claims = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
      if (!claims) return NextResponse.json({ error: 'Not authenticated' }, { status: 401, headers: NOINDEX });
    }
    return withNoindex(NextResponse.next());
  }

  // ── Languages ────────────────────────────────────────────────────
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.slice(3) || '/';
    return NextResponse.redirect(url, 308);
  }
  if (pathname === '/mr' || pathname.startsWith('/mr/')) return NextResponse.next();

  // Remember Marathi visitors: "/" → "/mr" only when they explicitly chose Marathi before.
  if (pathname === '/' && req.cookies.get('lang')?.value === 'mr' && !req.nextUrl.searchParams.has('lang')) {
    const url = req.nextUrl.clone();
    url.pathname = '/mr';
    return NextResponse.redirect(url, 307);
  }

  const url = req.nextUrl.clone();
  url.pathname = `/en${pathname === '/' ? '' : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip static assets, Next internals and metadata files.
  matcher: ['/((?!_next/static|_next/image|media/|brand/|favicon|icon|apple-icon|og.jpg|robots.txt|sitemap.xml|manifest.webmanifest).*)'],
};
