import type { Metadata, Viewport } from 'next';
import { Cinzel, Cormorant_Garamond, Fraunces, Manrope, Mukta, Tiro_Devanagari_Marathi } from 'next/font/google';
import { siteUrl as siteUrlFromEnv } from '@/lib/placeholder';
import './globals.css';

// Latin display + body, and Devanagari companions. Each CSS font stack lists both, so Marathi
// glyphs automatically fall through to the Devanagari face.
const display = Fraunces({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
// Header / hero lettering: classic capitals (SRUSHTI · FARM & RESORT) and an italic for "Stay • Relax • Enjoy".
const caps = Cinzel({ subsets: ['latin'], weight: ['600'], variable: '--font-caps', display: 'swap' });
const script = Cormorant_Garamond({ subsets: ['latin'], weight: ['500'], style: ['italic'], variable: '--font-script', display: 'swap' });
const body = Manrope({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const displayMr = Tiro_Devanagari_Marathi({ subsets: ['devanagari'], weight: '400', variable: '--font-display-mr', display: 'swap', preload: false });
const bodyMr = Mukta({ subsets: ['devanagari'], weight: ['400', '600'], variable: '--font-body-mr', display: 'swap', preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrlFromEnv()),
  title: { default: 'Srushti Farm & Resort', template: '%s · Srushti Farm & Resort' },
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#43250c' },
    { media: '(prefers-color-scheme: dark)', color: '#1f1308' },
  ],
};

// Sets the theme before first paint (no flash). Kept tiny and inline on purpose.
const themeScript = `(function(){try{var t=localStorage.getItem('sfr-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${caps.variable} ${script.variable} ${body.variable} ${displayMr.variable} ${bodyMr.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
