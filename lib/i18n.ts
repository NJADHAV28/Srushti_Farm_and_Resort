/**
 * Both languages at once: for SERVER components only. Browser components use useT() / useLang() and
 * import helpers from lib/i18n-shared.ts, so visitors never download the other language.
 */
import { en, type Dictionary } from './i18n-en';
import { mr } from './i18n-mr';
import type { Locale } from './i18n-shared';

export * from './i18n-shared';
export type { Dictionary };
export const getDictionary = (lang: Locale): Dictionary => (lang === 'mr' ? mr : en);
