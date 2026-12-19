import coreWebVitals from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

/** ESLint 9 flat config (Next.js 16). */
const config = [
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      // Plain <img> is intentional for admin previews, data-URL QR codes and the WebGL texture flow.
      '@next/next/no-img-element': 'off',
      // We deliberately read browser-only values (matchMedia, localStorage, location.hash) in a
      // mount effect and store them in state — the correct pattern for server-rendered pages.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    // BACKEND ISOLATION: browser-facing code (components/ and shared lib/) may never import the
    // backend (server/). Server code is additionally guarded by `import 'server-only'`.
    files: ['components/**/*.{ts,tsx}', 'lib/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/server', '@/server/*', '**/server/*'],
              message: 'Backend code (server/) must not be imported by components/ or lib/. Call an API route or pass data from a server component instead.',
            },
          ],
        },
      ],
    },
  },
  {
    // React Three Fiber mutates three.js objects inside useFrame by design; the language toggle
    // writes document.cookie. Both are intentional imperative updates.
    files: ['components/tour/TourScene.tsx', 'components/i18n/LanguageToggle.tsx'],
    rules: { 'react-hooks/immutability': 'off' },
  },
  { ignores: ['.next/**', '.open-next/**', '.wrangler/**', 'cloudflare-env.d.ts', 'node_modules/**', 'public/**', '.data/**', 'next-env.d.ts', 'scripts/**', 'tests/**'] },
];

export default config;
