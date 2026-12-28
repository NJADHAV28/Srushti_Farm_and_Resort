'use client';
import { usePathname, useRouter } from 'next/navigation';
import { localePath, type Locale } from '@/lib/i18n-shared';
import { useLang, useT } from './I18nProvider';

/** Path without the /mr prefix (proxy serves English unprefixed). */
function basePath(pathname: string) {
  if (pathname === '/mr') return '/';
  if (pathname.startsWith('/mr/')) return pathname.slice(3);
  if (pathname === '/en') return '/';
  if (pathname.startsWith('/en/')) return pathname.slice(3);
  return pathname || '/';
}

/** EN | मराठी segmented switch. Remembers the choice in a cookie and keeps the current page + section. */
export function LanguageToggle({ tone = 'auto', className = '' }: { tone?: 'auto' | 'light'; className?: string }) {
  const lang = useLang();
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();

  const go = (next: Locale) => {
    if (next === lang) return;
    document.cookie = `lang=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    router.push(localePath(next, basePath(pathname)) + hash, { scroll: false });
  };

  const base = tone === 'light' ? 'border-white/30 text-white' : 'border-ink/15 text-ink';
  const on = tone === 'light' ? 'bg-white text-wine-950' : 'bg-ink text-bg';

  return (
    <div role="group" aria-label={t.nav.language} className={`flex items-center rounded-full border p-0.5 text-xs font-semibold ${base} ${className}`}>
      {(['en', 'mr'] as Locale[]).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => go(l)}
          aria-pressed={lang === l}
          aria-label={l === 'en' ? 'English' : 'मराठी'}
          className={`rounded-full px-3 py-1.5 transition-colors duration-300 ${lang === l ? on : 'opacity-75 hover:opacity-100'}`}
        >
          {l === 'en' ? 'EN' : 'मराठी'}
        </button>
      ))}
    </div>
  );
}
