/** @type {import('next').NextConfig} */

// eslint-disable-next-line @typescript-eslint/no-require-imports -- this config file is CommonJS
const os = require('node:os');

const isDev = process.env.NODE_ENV !== 'production';
// Set by `npm run cf:build` (scripts/cf-build.mjs): building for Cloudflare Workers.
const forCloudflare = process.env.SFR_TARGET === 'cloudflare';

// Allow next/image to optimise photos uploaded through the admin panel to Supabase Storage.
const supabaseHost = (() => {
  try {
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return u && !/[<>]/.test(u) ? new URL(u).hostname : null;
  } catch {
    return null;
  }
})();
const supabase = supabaseHost ? `https://${supabaseHost}` : '';

/**
 * Content-Security-Policy: the browser may only load code and data from our own origin
 * (+ Supabase Storage for admin uploads, + the Google Maps embed). No third-party scripts.
 * 'unsafe-inline' is needed for Next's inline bootstrap + the no-flash theme script.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`.trim(),
  `media-src 'self' blob: ${supabase}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${supabase}${isDev ? ' ws: wss:' : ''}`.trim(),
  'frame-src https://www.google.com https://maps.google.com',
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
];

/**
 * `npm run dev` only: this computer's own network addresses, so the site also works when opened from
 * a phone on the same Wi-Fi (http://192.168.x.x:3000). Without this, Next.js blocks its dev scripts
 * for that address and the page shows but no button, map or gallery works. Read at start-up:
 * restart `npm run dev` after changing Wi-Fi. EXTRA_DEV_ORIGINS adds hostnames (comma separated),
 * e.g. a tunnel address.
 */
function devOrigins() {
  const own = Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a && a.family === 'IPv4' && !a.internal)
    .map((a) => a.address);
  const extra = (process.env.EXTRA_DEV_ORIGINS || '').split(',').map((h) => h.trim()).filter(Boolean);
  return [...new Set(['127.0.0.1', ...own, ...extra])];
}

const nextConfig = {
  reactStrictMode: true,
  ...(isDev ? { allowedDevOrigins: devOrigins() } : {}),
  poweredByHeader: false,
  // Don't auto-generate AGENTS.md in the project root.
  agentRules: false,
  // Never publish source maps of the browser bundles (keeps the original source private).
  productionBrowserSourceMaps: false,
  compiler: {
    // Strip console.log/info/debug from production browser code (keep errors & warnings).
    removeConsole: isDev ? false : { exclude: ['error', 'warn'] },
  },
  // Native / WASM packages used on the server only (built-in local database + Postgres driver).
  // Cloudflare: everything is bundled into the Worker and the built-in local database is left out.
  // Self-contained server in .next/standalone (Hostinger turns this on by itself; NEXT_OUTPUT=standalone for a VPS).
  ...(!forCloudflare && process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' } : {}),
  // Safety net: never copy the local database, secrets or other build output into .next/standalone.
  // (Runtime paths in server/local-db.ts and server/auth/session.ts carry /*turbopackIgnore*/ for the same reason.)
  outputFileTracingExcludes: {
    '*': ['.data/**', '.env*', '.dev.vars*', '.open-next/**', '.wrangler/**', '.git/**', 'srushti-hostinger.zip'],
  },
  serverExternalPackages: forCloudflare ? [] : ['@electric-sql/pglite', '@electric-sql/pglite-socket', 'postgres'],
  ...(forCloudflare
    ? {
        env: { SFR_RENDER_ON_REQUEST: '1' },
        turbopack: { resolveAlias: { '@/server/local-db': './server/local-db.cloudflare.ts' } },
      }
    : {}),
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 828, 1080, 1280, 1920],
    imageSizes: [96, 256, 384],
    qualities: [60, 70, 72, 75, 80],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // SVGs are never run through the optimiser.
    dangerouslyAllowSVG: false,
    remotePatterns: supabaseHost ? [{ protocol: 'https', hostname: supabaseHost, pathname: '/storage/v1/object/public/**' }] : [],
  },
  experimental: {
    // Don't write AGENTS.md upgrade notes into the project either.
    agentUpgrade: false,
    optimizePackageImports: ['framer-motion'],
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/media/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

module.exports = nextConfig;
