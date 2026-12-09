'use client';
import { createContext, useContext } from 'react';
import { getDictionary, localePath, type Dictionary, type Locale } from '@/lib/i18n';

const Ctx = createContext<Locale>('en');

/** Only the locale crosses the server→client boundary; dictionaries (which contain functions) are imported client-side. */
export function I18nProvider({ lang, children }: { lang: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export function useLang(): Locale {
  return useContext(Ctx);
}

export function useT(): Dictionary {
  return getDictionary(useContext(Ctx));
}

export function useLocalePath() {
  const lang = useContext(Ctx);
  return (path: string) => localePath(lang, path);
}
