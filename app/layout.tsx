import type { Metadata, Viewport } from 'next';
import { Fraunces, Manrope, Mukta, Tiro_Devanagari_Marathi } from 'next/font/google';
import { siteUrl as siteUrlFromEnv } from '@/lib/placeholder';
import './globals.css';

// Latin display + body, and Devanagari companions. Each CSS font stack lists both, so Marathi
// glyphs automatically fall through to the Devanagari face.
const display = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['SOFT', 'WONK', 'opsz'], variable: '--font-display', display: 'swap' });
const body = Manrope({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const displayMr = Tiro_Devanagari_Marathi({ subsets: ['devanagari'], weight: '400', style: ['normal', 'italic'], variable: '--font-display-mr', display: 'swap', preload: false });
const bodyMr = Mukta({ subsets: ['devanagari'], weight: ['400', '500', '600', '700'], variable: '--font-body-mr', display: 'swap', preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrlFromEnv()),
  title: { default: 'Srushti Farm & Resort', template: '%s · Srushti Farm & Resort' },
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3eee3' },
    { media: '(prefers-color-scheme: dark)', color: '#141810' },
  ],
};

// Sets the theme before first paint (no flash). Kept tiny and inline on purpose.
const themeScript = `(function(){try{var t=localStorage.getItem('sfr-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${displayMr.variable} ${bodyMr.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
