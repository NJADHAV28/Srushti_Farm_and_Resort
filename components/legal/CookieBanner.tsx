'use client';

import Link from 'next/link';
import { useLocalePath, useT } from '@/components/i18n/I18nProvider';
import { openConsent, saveConsent, useConsent, useConsentOpen } from './consent';

/**
 * Cookie banner. Shown until the visitor chooses; both choices are equally easy (same size and
 * style, no pre-selected option, nothing hidden), and the choice can be changed from the footer.
 */
export function CookieBanner() {
  const t = useT().legal;
  const lp = useLocalePath();
  const consent = useConsent();
  const [reopened, setReopened] = useConsentOpen();

  if (consent === undefined) return null;
  if (consent && !reopened) return null;

  const choose = (maps: boolean) => {
    saveConsent(maps);
    setReopened(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      aria-describedby="cookie-body"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-2xl rounded-2xl border border-wine-700/20 bg-cream-50 p-5 text-wine-950 shadow-[0_18px_50px_-12px_rgba(38,20,5,.45)] dark:border-white/10 dark:bg-wine-950 dark:text-cream-50 sm:inset-x-6 sm:bottom-6"
    >
      <p id="cookie-title" className="font-semibold">{t.banner.title}</p>
      <p id="cookie-body" className="mt-1.5 text-sm leading-relaxed text-wine-900 dark:text-cream-100">
        {t.banner.body}{' '}
        <Link href={lp('/cookies')} className="font-semibold underline underline-offset-2">{t.banner.more}</Link>
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => choose(false)} className="rounded-full border-2 border-wine-700 px-5 py-2.5 text-sm font-semibold text-wine-800 hover:bg-wine-700/10 dark:border-cream-100 dark:text-cream-50">
          {t.banner.necessary}
        </button>
        <button type="button" onClick={() => choose(true)} className="rounded-full border-2 border-wine-700 px-5 py-2.5 text-sm font-semibold text-wine-800 hover:bg-wine-700/10 dark:border-cream-100 dark:text-cream-50">
          {t.banner.acceptAll}
        </button>
      </div>
    </div>
  );
}

/** Footer link that re-opens the banner. */
export function CookieSettingsButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={openConsent} className="underline-offset-2 hover:text-white hover:underline">
      {label}
    </button>
  );
}
