'use client';
import { useEffect, useMemo, useState } from 'react';
import type { BookingRow, SiteSettings } from '@/lib/types';
import { addDays, nightsBetween, todayIST } from '@/lib/dates';
import { quoteStay } from '@/lib/pricing';
import { Icon } from '@/components/ui/Icon';
import { api, inr } from './api';

type Conflict = { kind: 'booking' | 'blocked'; code?: string; name?: string; source?: string; status?: string; from: string; to: string; reason?: string | null };
type Check = { available: boolean; nights: number; conflicts: Conflict[] };

const fmt = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * Add a phone / walk-in booking. Step 1: pick dates → we immediately check that the slot is free
 * (online + offline bookings + blocked nights). Step 2: guest + payment details → saved as a
 * confirmed offline booking. The server re-checks inside a locked transaction, so it can never
 * collide with an online booking made at the same moment.
 */
export function OfflineBookingPanel({ onCreated }: { onCreated: (b: BookingRow) => void }) {
  const today = todayIST();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [f, setF] = useState({
    checkIn: today, checkOut: addDays(today, 1), guests: 10, name: '', phone: '', email: '',
    amountPaid: 0, paymentMethod: 'cash' as 'cash' | 'upi' | 'bank', totalOverride: '', note: '', addons: [] as string[],
  });
  const [check, setCheck] = useState<Check | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ settings: SiteSettings }>('/api/admin/settings').then((d) => setSettings(d.settings)).catch(() => {});
  }, []);

  // Live availability check whenever the dates change.
  useEffect(() => {
    if (!f.checkIn || !f.checkOut || f.checkOut <= f.checkIn) {
      setCheck(null);
      return;
    }
    setChecking(true);
    const t = setTimeout(() => {
      api<Check>(`/api/admin/slot-check?from=${f.checkIn}&to=${f.checkOut}`)
        .then(setCheck)
        .catch((e) => setError((e as Error).message))
        .finally(() => setChecking(false));
    }, 250);
    return () => clearTimeout(t);
  }, [f.checkIn, f.checkOut]);

  const nights = f.checkOut > f.checkIn ? nightsBetween(f.checkIn, f.checkOut) : 0;
  const quote = useMemo(
    () => (settings && nights > 0 && f.guests > 0 ? quoteStay(f.guests, nights, settings.pricing, f.addons, settings.addons) : null),
    [settings, nights, f.guests, f.addons],
  );
  const total = f.totalOverride !== '' ? Number(f.totalOverride) : quote?.total ?? 0;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const d = await api<{ booking: BookingRow }>('/api/admin/bookings', {
        method: 'POST',
        body: { ...f, totalOverride: f.totalOverride === '' ? '' : Number(f.totalOverride) },
      });
      onCreated(d.booking);
    } catch (err) {
      setError((err as Error).message);
      // Refresh the slot check: someone may have just booked online.
      api<Check>(`/api/admin/slot-check?from=${f.checkIn}&to=${f.checkOut}`).then(setCheck).catch(() => {});
    } finally {
      setSaving(false);
    }
  };

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  return (
    <form onSubmit={save} className="card mb-6 grid gap-6 p-5 lg:grid-cols-[1fr_1.2fr] lg:p-6">
      {/* Step 1 — dates + availability */}
      <div>
        <h3 className="font-serif text-2xl">1 · Check the slot</h3>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label><span className="label">Check-in</span><input type="date" className="input" min={addDays(today, -1)} value={f.checkIn} onChange={(e) => { const v = e.target.value; set('checkIn', v); if (f.checkOut <= v) set('checkOut', addDays(v, 1)); }} required /></label>
          <label><span className="label">Check-out</span><input type="date" className="input" min={addDays(f.checkIn, 1)} value={f.checkOut} onChange={(e) => set('checkOut', e.target.value)} required /></label>
        </div>
        <div className="mt-4" aria-live="polite">
          {checking ? (
            <p className="rounded-2xl bg-ink/5 p-4 text-sm text-muted">Checking availability…</p>
          ) : check ? (
            check.available ? (
              <p className="flex items-center gap-2 rounded-2xl bg-[#2f7d3a]/10 p-4 text-sm font-semibold text-[#235e2b] dark:text-[#8fd19a]">
                <Icon name="check" className="h-5 w-5" /> Free — {check.nights} night{check.nights > 1 ? 's' : ''} ({fmt(f.checkIn)} → {fmt(f.checkOut)}) can be booked.
              </p>
            ) : (
              <div className="rounded-2xl bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-200">
                <p className="flex items-center gap-2 font-semibold"><Icon name="close" className="h-5 w-5" /> Not available — this period overlaps:</p>
                <ul className="mt-2 space-y-1">
                  {check.conflicts.map((c, i) => (
                    <li key={i}>
                      {c.kind === 'booking'
                        ? `${c.code} · ${c.name} (${c.source}, ${c.status?.replace('_', ' ')}) · ${fmt(c.from)} → ${fmt(c.to)}`
                        : `Blocked night ${fmt(c.from)}${c.reason ? ` — ${c.reason}` : ''}`}
                    </li>
                  ))}
                </ul>
              </div>
            )
          ) : (
            <p className="rounded-2xl bg-ink/5 p-4 text-sm text-muted">Pick check-in and check-out dates.</p>
          )}
        </div>
        {quote && (
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Standard price ({f.guests} guests × {nights} night{nights > 1 ? 's' : ''})</dt><dd className="tabular-nums">{inr(quote.total)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Total for this booking</dt><dd className="tabular-nums">{inr(total)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Balance after payment received</dt><dd className="tabular-nums">{inr(Math.max(0, total - f.amountPaid))}</dd></div>
          </dl>
        )}
      </div>

      {/* Step 2 — guest + payment */}
      <div className={check?.available ? '' : 'pointer-events-none opacity-50'} aria-disabled={!check?.available}>
        <h3 className="font-serif text-2xl">2 · Guest & payment</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="label">Guest name</span><input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} required minLength={2} /></label>
          <label><span className="label">Mobile (+91)</span><input className="input" type="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} required placeholder="98765 43210" /></label>
          <label><span className="label">Email (optional)</span><input className="input" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
          <label><span className="label">Guests</span><input className="input" type="number" min={1} max={200} value={f.guests} onChange={(e) => set('guests', Math.max(1, Number(e.target.value) || 1))} /></label>
          <label><span className="label">Custom total ₹ (optional)</span><input className="input" type="number" min={0} placeholder={quote ? String(quote.total) : ''} value={f.totalOverride} onChange={(e) => set('totalOverride', e.target.value)} /></label>
          <label><span className="label">Amount received ₹</span><input className="input" type="number" min={0} value={f.amountPaid} onChange={(e) => set('amountPaid', Math.max(0, Number(e.target.value) || 0))} /></label>
          <label><span className="label">Received by</span>
            <select className="input" value={f.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value as typeof f.paymentMethod)}>
              <option value="cash">Cash</option><option value="upi">UPI</option><option value="bank">Bank transfer</option>
            </select>
          </label>
          <label className="sm:col-span-2"><span className="label">Note (optional)</span><input className="input" value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="Booked over the phone, birthday group…" /></label>
        </div>
        {error && <p className="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
        <button type="submit" disabled={!check?.available || saving} className="btn-forest mt-4 w-full sm:w-auto">
          {saving ? 'Saving…' : 'Confirm offline booking'}
        </button>
      </div>
    </form>
  );
}
