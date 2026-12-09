/** Date helpers. All booking dates are plain calendar dates (YYYY-MM-DD) in India Standard Time. */

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date in IST as YYYY-MM-DD. */
export function todayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function parseISO(d: string): Date {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

export function toISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((parseISO(checkOut).getTime() - parseISO(checkIn).getTime()) / 86_400_000);
}

/** Each night of the stay: [checkIn, checkOut) */
export function eachNight(checkIn: string, checkOut: string): string[] {
  const out: string[] = [];
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) out.push(d);
  return out;
}

export function isValidISODate(s: string): boolean {
  return ISO_DATE.test(s) && toISO(parseISO(s)) === s;
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }, lang: 'en' | 'mr' = 'en') {
  return new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', { ...opts, timeZone: 'UTC', numberingSystem: 'latn' }).format(parseISO(iso));
}
