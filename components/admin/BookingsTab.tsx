'use client';
import { useCallback, useEffect, useState } from 'react';
import type { BookingRow, BookingStatus } from '@/lib/types';
import { Icon } from '@/components/ui/Icon';
import { api, inr } from './api';
import { OfflineBookingPanel } from './OfflineBookingPanel';
import { ShareBookingLink } from './ShareBookingLink';

const STATUSES: { id: 'all' | BookingStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending_verification', label: 'UPI to verify' },
  { id: 'pending_payment', label: 'Awaiting advance' },
  { id: 'paid', label: 'Advance paid' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'expired', label: 'Expired' },
];

// Status pills always carry a text label (never color alone).
const PILL: Record<BookingStatus, string> = {
  pending_verification: 'bg-[#4a62c4]/15 text-[#34489a] dark:text-[#a9b6f0]',
  pending_payment: 'bg-peach-300/40 text-wine-900 dark:text-peach-200',
  paid: 'bg-[#2f7d3a]/15 text-[#235e2b] dark:text-[#8fd19a]',
  confirmed: 'bg-[#2f7d3a] text-white',
  cancelled: 'bg-ink/10 text-muted line-through',
  expired: 'bg-ink/10 text-muted',
};
const label = (s: BookingStatus) => STATUSES.find((x) => x.id === s)?.label ?? s;
const fmt = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' });

export function BookingsTab() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | BookingStatus>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<BookingRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [payMethod, setPayMethod] = useState<'cash' | 'upi' | 'bank'>('cash');

  const params = new URLSearchParams({ status, ...(q && { q }), ...(from && { from }), ...(to && { to }) }).toString();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await api<{ bookings: BookingRow[] }>(`/api/admin/bookings?${params}`);
      setRows(d.bookings);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const act = async (b: BookingRow, action: string, note?: string) => {
    const balance = b.totalAmount - b.amountPaid;
    const confirmText: Record<string, string> = {
      cancel: `Cancel booking ${b.bookingCode}? The dates will be released${b.email ? ' and the guest emailed' : ''}.`,
      verify_upi: `Confirm you received the UPI advance of ${inr(b.advanceAmount)} with UTR ${b.upiUtr}?`,
      reject_upi: `Reject UTR ${b.upiUtr}? The guest gets 24h to pay again.`,
      mark_advance_paid: `Mark the advance of ${inr(b.advanceAmount)} as received by ${payMethod}?`,
      mark_fully_paid: `Mark ${b.bookingCode} as FULLY paid (balance ${inr(balance)} received by ${payMethod})?`,
    };
    if (confirmText[action] && !confirm(confirmText[action])) return;
    try {
      const d = await api<{ booking: BookingRow }>(`/api/admin/bookings/${b.id}`, { method: 'PATCH', body: { action, note, method: payMethod } });
      setOpen(d.booking);
      load();
    } catch (e) {
      alert((e as Error).message);
    }
  };

  return (
    <div>
      <div className="mb-6"><ShareBookingLink compact /></div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Online bookings pay the advance by UPI. Phone / walk-in guests can be added as offline bookings — they block the same dates.</p>
        <button type="button" className="btn-forest" onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
          <Icon name={adding ? 'close' : 'plus'} className="h-4 w-4" /> {adding ? 'Close' : 'Add offline booking'}
        </button>
      </div>
      {adding && (
        <OfflineBookingPanel
          onCreated={(b) => {
            setAdding(false);
            setOpen(b);
            load();
          }}
        />
      )}

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <label className="min-w-[220px] flex-1">
          <span className="label">Search</span>
          <span className="relative block">
            <Icon name="search" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input className="input !pl-9" placeholder="Name, phone, email, booking ID, UTR" value={q} onChange={(e) => setQ(e.target.value)} />
          </span>
        </label>
        <label>
          <span className="label">Status</span>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label><span className="label">Stay from</span><input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label><span className="label">Stay to</span><input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <a href={`/api/admin/bookings/export?${params}`} className="btn-outline"><Icon name="download" className="h-4 w-4" /> Export CSV</a>
      </div>

      {error && <p className="mt-4 text-red-600">{error}</p>}
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wider text-muted">
            <tr className="border-b border-ink/10">
              <th className="p-3">Booking</th><th className="p-3">Guest</th><th className="p-3">Stay</th><th className="p-3">Guests</th>
              <th className="p-3 text-right">Total</th><th className="p-3 text-right">Paid</th><th className="p-3 text-right">Balance</th><th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="cursor-pointer border-b border-ink/5 hover:bg-ink/[0.03]" onClick={() => setOpen(b)}>
                <td className="p-3">
                  <span className="font-mono text-xs">{b.bookingCode}</span>
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${b.source === 'offline' ? 'bg-coral-200 text-coral-700' : 'bg-blush-200 text-wine-800'}`}>{b.source}</span>
                </td>
                <td className="p-3"><p className="font-medium">{b.name}</p><p className="text-xs text-muted">{b.phone}</p></td>
                <td className="p-3">{fmt(b.checkIn)} → {fmt(b.checkOut)}<p className="text-xs text-muted">{b.nights} night{b.nights > 1 ? 's' : ''}</p></td>
                <td className="p-3">{b.guests}</td>
                <td className="p-3 text-right tabular-nums">{inr(b.totalAmount)}</td>
                <td className="p-3 text-right tabular-nums">{inr(b.amountPaid)}</td>
                <td className={`p-3 text-right tabular-nums ${b.totalAmount - b.amountPaid > 0 ? 'font-semibold' : 'text-muted'}`}>{inr(b.totalAmount - b.amountPaid)}</td>
                <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PILL[b.status]}`}>{label(b.status)}</span></td>
              </tr>
            ))}
            {!rows.length && !loading && <tr><td colSpan={8} className="p-8 text-center text-muted">No bookings match these filters.</td></tr>}
            {loading && !rows.length && <tr><td colSpan={8} className="p-8 text-center text-muted">Loading…</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setOpen(null)} role="dialog" aria-modal="true" aria-label={`Booking ${open.bookingCode}`}>
          <div className="h-full w-full max-w-lg overflow-y-auto bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-sm text-muted">{open.bookingCode} · {open.source}</p>
                <h2 className="font-serif text-3xl">{open.name}</h2>
                <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${PILL[open.status]}`}>{label(open.status)}</span>
              </div>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5"><Icon name="close" /></button>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-ink/5 p-3"><p className="text-[11px] uppercase text-muted">Total</p><p className="font-serif text-xl tabular-nums">{inr(open.totalAmount)}</p></div>
              <div className="rounded-2xl bg-[#2f7d3a]/10 p-3"><p className="text-[11px] uppercase text-muted">Paid</p><p className="font-serif text-xl tabular-nums">{inr(open.amountPaid)}</p></div>
              <div className="rounded-2xl bg-coral-200/50 p-3"><p className="text-[11px] uppercase text-muted">Balance</p><p className="font-serif text-xl tabular-nums">{inr(open.totalAmount - open.amountPaid)}</p></div>
            </div>

            <dl className="mt-4 divide-y divide-ink/10 text-sm">
              {[
                ['Phone', <a key="p" className="text-accent" href={`tel:${open.phone}`}>{open.phone}</a>],
                ['WhatsApp', <a key="w" className="text-accent" target="_blank" rel="noreferrer" href={`https://wa.me/${open.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${open.name}, regarding your Srushti Farm booking ${open.bookingCode}`)}`}>Message guest</a>],
                ...(open.email ? [['Email', open.email]] : []),
                ['Check-in', fmt(open.checkIn)],
                ['Check-out', fmt(open.checkOut)],
                ['Nights / guests', `${open.nights} / ${open.guests}`],
                ['Stay amount', inr(open.roomAmount)],
                ...open.addons.map((a) => [a.label, inr(a.amount)]),
                ...(open.source === 'online' ? [['Online advance', inr(open.advanceAmount)]] : []),
                ['Payment', open.paymentMethod ?? '—'],
                ...(open.upiUtr ? [['UPI UTR', open.upiUtr]] : []),
                ...(open.paidAt ? [['First payment', new Date(open.paidAt).toLocaleString('en-IN')]] : []),
                ['Created', new Date(open.createdAt).toLocaleString('en-IN')],
              ].map(([k, v], i) => (
                <div key={i} className="flex justify-between gap-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
              ))}
            </dl>
            {open.specialRequests && <div className="mt-4 rounded-2xl bg-ink/5 p-4 text-sm"><p className="label">Special requests</p>{open.specialRequests}</div>}
            {open.adminNotes && <pre className="mt-4 whitespace-pre-wrap rounded-2xl bg-ink/5 p-4 font-sans text-xs text-muted">{open.adminNotes}</pre>}

            <div className="mt-6 space-y-3">
              {open.status === 'pending_verification' && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-forest" onClick={() => act(open, 'verify_upi')}><Icon name="check" className="h-4 w-4" /> Verify UPI advance</button>
                  <button type="button" className="btn-outline" onClick={() => act(open, 'reject_upi')}>Reject UTR</button>
                </div>
              )}
              {open.status !== 'cancelled' && open.amountPaid < open.totalAmount && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-ink/10 p-3">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Received by{' '}
                    <select className="input ml-1 !inline-block !w-auto !py-1.5" value={payMethod} onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}>
                      <option value="cash">Cash</option><option value="upi">UPI</option><option value="bank">Bank</option>
                    </select>
                  </label>
                  {['pending_payment', 'expired'].includes(open.status) && (
                    <button type="button" className="btn-outline !py-2" onClick={() => act(open, 'mark_advance_paid')}>Advance received</button>
                  )}
                  <button type="button" className="btn-outline !py-2" onClick={() => act(open, 'mark_fully_paid')}>Fully paid (balance {inr(open.totalAmount - open.amountPaid)})</button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {['paid', 'pending_verification', 'pending_payment'].includes(open.status) && <button type="button" className="btn-gold" onClick={() => act(open, 'confirm')}>Confirm booking</button>}
                {open.status !== 'cancelled' && (
                  <button type="button" className="btn-outline !border-red-500/40 !text-red-600" onClick={() => { const n = prompt('Reason for cancelling (optional)') ?? undefined; act(open, 'cancel', n || undefined); }}>Cancel</button>
                )}
                <button type="button" className="btn-outline" onClick={() => { const n = prompt('Add a note'); if (n) act(open, 'note', n); }}>Add note</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
