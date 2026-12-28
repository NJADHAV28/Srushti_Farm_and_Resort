/**
 * Language helpers without the texts: safe to import in browser components (the texts are in
 * lib/i18n-en.ts / lib/i18n-mr.ts and each visitor downloads only their own language).
 * English is the default (served at "/"), Marathi lives at "/mr".
 * Database content (rooms, menu, add-ons, policies) has its own *_mr columns — see localize().
 */
export const LOCALES = ['en', 'mr'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const isLocale = (v: string | undefined | null): v is Locale => v === 'en' || v === 'mr';

/** Path for a locale: English has no prefix, Marathi uses /mr. */
export function localePath(lang: Locale, path = '/') {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (lang === 'en') return clean;
  return clean === '/' ? '/mr' : `/mr${clean}`;
}

/** Number formatting that keeps Western digits (clearer for prices) in both languages. */
export const numberLocale = (lang: Locale) => (lang === 'mr' ? 'mr-IN-u-nu-latn' : 'en-IN');

/** Pick the Marathi variant of a DB field when available. */
export function localize<T extends Record<string, unknown>>(row: T, field: keyof T & string, lang: Locale): string {
  if (lang === 'mr') {
    const mr = row[`${field}Mr`];
    if (typeof mr === 'string' && mr.trim()) return mr;
  }
  const v = row[field];
  return typeof v === 'string' ? v : '';
}
