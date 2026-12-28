'use client';
import { en } from '@/lib/i18n-en';
import { I18nContext } from './I18nProvider';

const value = { lang: 'en' as const, t: en };

export function EnglishProvider({ children }: { children: React.ReactNode }) {
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
