'use client';

import { useEffect, useState } from 'react';

/**
 * The visitor's cookie choice, kept in localStorage ("sfr-consent").
 * Only one optional thing exists on this site: the Google Map embed (third-party cookies).
 */
export type Consent = { v: 1; maps: boolean; at: string };

const KEY = 'sfr-consent';
const CHANGE = 'sfr-consent-change';
const OPEN = 'sfr-consent-open';

export function readConsent(): Consent | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null') as Consent | null;
    return c && c.v === 1 && typeof c.maps === 'boolean' ? c : null;
  } catch {
    return null;
  }
}

export function saveConsent(maps: boolean) {
  const c: Consent = { v: 1, maps, at: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {}
  window.dispatchEvent(new CustomEvent(CHANGE, { detail: c }));
}

/** Re-opens the banner (footer "Cookie settings"). */
export const openConsent = () => window.dispatchEvent(new Event(OPEN));

/** undefined = not read yet (server render / first paint), null = no choice made. */
export function useConsent(): Consent | null | undefined {
  const [c, setC] = useState<Consent | null | undefined>(undefined);
  useEffect(() => {
    setC(readConsent());
    const on = () => setC(readConsent());
    window.addEventListener(CHANGE, on);
    window.addEventListener('storage', on);
    return () => {
      window.removeEventListener(CHANGE, on);
      window.removeEventListener('storage', on);
    };
  }, []);
  return c;
}

export function useConsentOpen(): [boolean, (v: boolean) => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);
  return [open, setOpen];
}
