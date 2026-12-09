'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { addDays, parseISO, toISO, todayIST } from '@/lib/dates';
import { Icon } from '@/components/ui/Icon';
import { api } from './api';

type CalBooking = { id: string; bookingCode: string; name: string; guests: number; status: string; checkIn: string; checkOut: string };
type Blocked = { day: string; reason: string | null };

export function CalendarTab() {
  const today = todayIST();
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<{ bookings: CalBooking[]; blocked: Blocked[] }>({ bookings: [], blocked: [] });
  const [sel, setSel] = useState<{ a: string | null; b: string | null }>({ a: null, b: null });
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');

  const month = useMemo(() => {
    const t = parseISO(today);
    const first = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + offset, 1));
    const next = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1));
    return { first: toISO(first), next: toISO(next), label: first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }), lead: (first.getUTCDay() + 6) % 7 };
  }, [offset, today]);

  const load = useCallback(async () => {
    const d = await api<{ bookings: CalBooking[]; blocked: Blocked[] }>(`/api/admin/calendar?from=${month.first}&to=${month.next}`);
    setData(d);
  }, [month]);
  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [load]);

  const days: string[] = [];
  for (let d = month.first; d < month.next; d = addDays(d, 1)) days.push(d);
  const bookingOn = (d: string) => data.bookings.find((b) => d >= b.checkIn && d < b.checkOut);
  const blockedOn = (d: string) => data.blocked.find((b) => b.day === d);
  const [lo, hi] = sel.a && sel.b ? [sel.a < sel.b ? sel.a : sel.b, sel.a < sel.b ? sel.b : sel.a] : [sel.a, sel.a];

  const click = (d: string) => setSel((s) => (!s.a || s.b ? { a: d, b: null } : { a: s.a, b: d }));

  const run = async (method: 'POST' | 'DELETE') => {
    if (!lo || !hi) return;
    try {
      await api('/api/admin/calendar', { method, body: { from: lo, to: hi, reason: reason || undefined } });
      setMsg(method === 'POST' ? `Blocked ${lo} → ${hi}` : `Unblocked ${lo} → ${hi}`);
      setSel({ a: null, b: null });
      setReason('');
      load();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-ink/15" onClick={() => setOffset((o) => o - 1)} aria-label="Previous month"><Icon name="arrowLeft" className="h-4 w-4" /></button>
          <p className="font-serif text-2xl">{month.label}</p>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-ink/15" onClick={() => setOffset((o) => o + 1)} aria-label="Next month"><Icon name="arrow" className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-muted">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: month.lead }, (_, i) => <span key={`l${i}`} />)}
          {days.map((d) => {
            const bk = bookingOn(d);
            const bl = blockedOn(d);
            const inSel = lo && hi && d >= lo && d <= hi;
            return (
              <button
                key={d}
                type="button"
                onClick={() => click(d)}
                title={bk ? `${bk.bookingCode} · ${bk.name} (${bk.status})` : bl ? `Blocked${bl.reason ? `: ${bl.reason}` : ''}` : 'Available'}
                className={`min-h-[64px] rounded-xl border p-1.5 text-left text-xs transition ${inSel ? 'border-accent ring-2 ring-accent' : 'border-ink/10'} ${bk ? (bk.status === 'paid' || bk.status === 'confirmed' ? 'bg-[#2f7d3a]/15' : 'bg-[#4a62c4]/10') : bl ? 'bg-[repeating-linear-gradient(45deg,rgb(var(--ink)/.12)_0_3px,transparent_3px_7px)]' : ''} ${d < today ? 'opacity-50' : ''}`}
              >
                <span className="font-semibold">{Number(d.slice(8))}</span>
                {bk && <span className="mt-1 block truncate">{bk.name}</span>}
                {bk && <span className="block text-[10px] text-muted">{bk.status.replace('_', ' ')}</span>}
                {bl && !bk && <span className="mt-1 block truncate text-muted">Blocked</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card h-fit space-y-4 p-5">
        <h3 className="font-semibold">Block / unblock dates</h3>
        <p className="text-sm text-muted">Tap a start date and an end date on the calendar. Blocked nights can’t be booked online.</p>
        <p className="rounded-xl bg-ink/5 p-3 text-sm">{lo ? `${lo}${hi && hi !== lo ? ` → ${hi}` : ''}` : 'No dates selected'}</p>
        <label className="block"><span className="label">Reason (optional)</span><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Maintenance, private event…" /></label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-forest" disabled={!lo} onClick={() => run('POST')}>Block dates</button>
          <button type="button" className="btn-outline" disabled={!lo} onClick={() => run('DELETE')}>Unblock</button>
        </div>
        {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
        <ul className="space-y-1 text-xs text-muted">
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-[#2f7d3a]/40" /> Paid / confirmed booking</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-[#4a62c4]/40" /> Awaiting payment / verification</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-[repeating-linear-gradient(45deg,rgb(var(--ink)/.3)_0_2px,transparent_2px_4px)]" /> Blocked</li>
        </ul>
      </div>
    </div>
  );
}
