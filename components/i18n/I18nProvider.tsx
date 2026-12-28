'use client';
import { createContext, useContext } from 'react';
import type { Dictionary } from '@/lib/i18n-en';
import { localePath, type Locale } from '@/lib/i18n-shared';

/** Filled by EnglishProvider / MarathiProvider, which each bring only their own language. */
export const I18nContext = createContext<{ lang: Locale; t: Dictionary | null }>({ lang: 'en', t: null });

export function useLang(): Locale {
  return useContext(I18nContext).lang;
}

export function useT(): Dictionary {
  const { t } = useContext(I18nContext);
  if (!t) throw new Error('useT() needs EnglishProvider or MarathiProvider above it');
  return t;
}

export function useLocalePath() {
  const lang = useLang();
  return (path: string) => localePath(lang, path);
}
