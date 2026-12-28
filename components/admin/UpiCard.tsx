'use client';
import { useEffect, useState } from 'react';
import { api } from './api';

type Upi = { upiId: string; payeeName: string; source: 'admin' | 'env' | 'none'; qrSvg: string | null };

/** The UPI ID guests pay the advance to. Saving asks for the admin password again. */
export function UpiCard() {
  const [saved, setSaved] = useState<Upi | null>(null);
  const [f, setF] = useState({ upiId: '', payeeName: '', password: '' });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Upi>('/api/admin/upi')
      .then((d) => {
        setSaved(d);
        setF({ upiId: d.upiId, payeeName: d.payeeName, password: '' });
      })
      .catch((e) => setMsg({ ok: false, text: (e as Error).message }));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const d = await api<Upi>('/api/admin/upi', { method: 'PUT', body: f });
      setSaved(d);
      setF({ upiId: d.upiId, payeeName: d.payeeName, password: '' });
      setMsg({ ok: true, text: 'Saved ✓ New payments go to this UPI ID. Scan the code to check it opens your account.' });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card p-6 xl:col-span-2" aria-labelledby="upi-title">
      <h2 id="upi-title" className="font-serif text-2xl">UPI payments</h2>
      <p className="mt-1 text-sm text-muted">Guests pay the online advance to this UPI ID.</p>
      {!saved ? (
        <p className="mt-4 text-sm text-muted">{msg?.text ?? 'Loading…'}</p>
      ) : (
        <div className="mt-5 grid gap-6 md:grid-cols-[1fr_auto]">
          <form onSubmit={save} className="space-y-4">
            {saved.source === 'none' && <p className="rounded-xl bg-peach-300/40 p-3 text-sm text-wine-900 dark:text-peach-200" role="status">No UPI ID yet, so guests cannot pay online.</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label">UPI ID</span>
                <input id="upi-id" className="input" value={f.upiId} onChange={(e) => setF({ ...f, upiId: e.target.value })} placeholder="name@okhdfcbank" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" required />
              </label>
              <label className="block">
                <span className="label">Name shown to guests</span>
                <input id="upi-name" className="input" value={f.payeeName} onChange={(e) => setF({ ...f, payeeName: e.target.value })} maxLength={50} autoComplete="off" required />
              </label>
            </div>
            <label className="block sm:max-w-sm">
              <span className="label">Your admin password</span>
              <input id="upi-password" className="input" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
              <span className="mt-1 block text-xs text-muted">Needed because this decides where the money goes. You also get an alert when the UPI ID changes.</span>
            </label>
            <button type="submit" className="btn-forest" disabled={busy}>{busy ? 'Saving…' : 'Save UPI ID'}</button>
            {msg && <p className={`text-sm ${msg.ok ? 'text-[#235e2b] dark:text-[#8fd19a]' : 'text-red-700 dark:text-red-300'}`} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
          </form>
          {saved.qrSvg && (
            <figure className="w-44">
              <img src={saved.qrSvg} alt={`QR code for ${saved.upiId}`} className="w-full rounded-2xl bg-white p-2" />
              <figcaption className="mt-2 break-all text-center text-xs text-muted">In use now: <b className="text-ink">{saved.upiId}</b></figcaption>
            </figure>
          )}
        </div>
      )}
    </section>
  );
}
