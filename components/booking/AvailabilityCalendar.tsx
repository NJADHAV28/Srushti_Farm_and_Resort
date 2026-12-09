'use client';
import { useMemo, useState } from 'react';
import { addDays, parseISO, toISO } from '@/lib/dates';
import { Icon } from '@/components/ui/Icon';
import { useLang, useT } from '@/components/i18n/I18nProvider';

type Props = {
  today: string;
  booked: Set<string>;
  blocked: Set<string>;
  checkIn: string | null;
  checkOut: string | null;
  maxNights: number;
  loading: boolean;
  onChange: (checkIn: string | null, checkOut: string | null, error?: string) => void;
};


function monthDays(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toISO(new Date(Date.UTC(year, month, d))));
  return cells;
}

/**
 * Real-time availability calendar. A date cell represents the NIGHT starting that day.
 * Booked / blocked nights can't be selected; check-out may fall on a booked night (same-day turnover).
 */
export function AvailabilityCalendar({ today, booked, blocked, checkIn, checkOut, maxNights, loading, onChange }: Props) {
  const t = useT();
  const lang = useLang();
  const b = t.booking;
  const intl = lang === 'mr' ? 'mr-IN' : 'en-IN';
  const [offset, setOffset] = useState(0);
  const [hover, setHover] = useState<string | null>(null);

  const months = useMemo(() => {
    const t = parseISO(today);
    return [0, 1].map((i) => {
      const d = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + offset + i, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth(), label: d.toLocaleString(intl, { month: 'long', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' }) };
    });
  }, [offset, today, intl]);

  const unavailable = (d: string) => booked.has(d) || blocked.has(d);

  const rangeFree = (from: string, to: string) => {
    for (let d = from; d < to; d = addDays(d, 1)) if (unavailable(d)) return false;
    return true;
  };

  const pick = (d: string) => {
    if (!checkIn || checkOut || d <= checkIn) {
      if (unavailable(d)) return onChange(null, null, b.alreadyBooked);
      return onChange(d, null);
    }
    const nights = Math.round((parseISO(d).getTime() - parseISO(checkIn).getTime()) / 86400000);
    if (nights > maxNights) return onChange(checkIn, null, b.tooLong(maxNights));
    if (!rangeFree(checkIn, d)) return onChange(checkIn, null, b.rangeTaken);
    onChange(checkIn, d);
  };

  const end = checkOut ?? (checkIn && hover && hover > checkIn ? hover : null);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <button type="button" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/15 disabled:opacity-30" onClick={() => setOffset((o) => o - 1)} disabled={offset === 0} aria-label={b.prevMonth}>
          <Icon name="arrowLeft" className="h-4 w-4" />
        </button>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-surface ring-1 ring-ink/20" /> {b.legend.available}</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-coral-400/80" /> {b.legend.booked}</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-ink/25" /> {b.legend.blocked}</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-wine-800" /> {b.legend.yours}</span>
        </div>
        <button type="button" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/15 disabled:opacity-30" onClick={() => setOffset((o) => o + 1)} disabled={offset >= 12} aria-label={b.nextMonth}>
          <Icon name="arrow" className="h-4 w-4" />
        </button>
      </div>

      <div className={`grid gap-6 md:grid-cols-2 ${loading ? 'animate-pulse' : ''}`}>
        {months.map((mo, mi) => (
          <div key={mo.label} className={mi === 1 ? 'hidden md:block' : ''}>
            <p className="mb-3 text-center font-serif text-xl">{mo.label}</p>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-muted" aria-hidden>
              {b.weekdays.map((w) => <span key={w}>{w}</span>)}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1" aria-label={mo.label}>
              {monthDays(mo.y, mo.m).map((d, i) => {
                if (!d) return <span key={`e${i}`} />;
                const past = d < today;
                const isBooked = booked.has(d);
                const isBlocked = blocked.has(d);
                const inRange = checkIn && end ? d >= checkIn && d < end : d === checkIn;
                const isEdge = d === checkIn || d === checkOut;
                // A booked night may still be chosen as the CHECK-OUT day.
                const disabled = past || ((isBooked || isBlocked) && !(checkIn && !checkOut && d > checkIn));
                const state = past ? b.dayStates.past : isBooked ? b.dayStates.booked : isBlocked ? b.dayStates.blocked : b.dayStates.available;
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={disabled}
                    onClick={() => pick(d)}
                    onMouseEnter={() => setHover(d)}
                    aria-pressed={!!inRange}
                    aria-label={`${parseISO(d).toLocaleDateString(intl, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC', numberingSystem: 'latn' })}, ${state}${d === checkIn ? `, ${b.dayStates.checkIn}` : ''}${d === checkOut ? `, ${b.dayStates.checkOut}` : ''}`}
                    className={[
                      'relative aspect-square rounded-full text-sm tabular-nums transition',
                      past ? 'text-muted/40' : '',
                      isBooked && !past ? 'bg-coral-400/80 text-white line-through decoration-white/60' : '',
                      isBlocked && !past ? 'bg-ink/25 text-ink/50' : '',
                      !past && !isBooked && !isBlocked ? 'bg-surface hover:ring-2 hover:ring-accent' : '',
                      inRange && !isEdge ? '!bg-blush-300 !text-wine-950 !no-underline' : '',
                      isEdge ? '!bg-wine-800 font-bold !text-cream-50' : '',
                    ].join(' ')}
                  >
                    {Number(d.slice(8))}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
