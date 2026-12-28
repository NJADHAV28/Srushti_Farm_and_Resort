'use client';
import { mr } from '@/lib/i18n-mr';
import { I18nContext } from './I18nProvider';

const value = { lang: 'mr' as const, t: mr };

export function MarathiProvider({ children }: { children: React.ReactNode }) {
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
