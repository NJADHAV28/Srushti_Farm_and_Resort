'use client';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { api } from './api';

type Settings = { email: string; whatsapp: string; onlineBooking: boolean; upiSubmitted: boolean; offlineBooking: boolean };
type Status = { settings: Settings; emailReady: boolean; emailFrom: string; whatsappProvider: 'callmebot' | 'meta' | null };
type Result = { ok: boolean; skipped?: boolean; provider?: string; error?: string };

function Chip({ ok, text }: { ok: boolean; text: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${ok ? 'bg-[#2f7d3a]/15 text-[#235e2b] dark:text-[#8fd19a]' : 'bg-peach-300/40 text-wine-900 dark:text-peach-200'}`}>
      <Icon name={ok ? 'check' : 'clock'} className="h-3.5 w-3.5" /> {text}
    </span>
  );
}

/** Owner booking alerts: where they go, which events send one, and a test button. */
export function NotificationsCard() {
  const [status, setStatus] = useState<Status | null>(null);
  const [f, setF] = useState<Settings | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState<{ email: Result; whatsapp: Result } | null>(null);

  useEffect(() => {
    api<Status>('/api/admin/notifications')
      .then((d) => {
        setStatus(d);
        setF(d.settings);
      })
      .catch((e) => setMsg((e as Error).message));
  }, []);

  if (!f || !status) return <section className="card p-6 text-sm text-muted">{msg || 'Loading booking alerts…'}</section>;

  const save = async () => {
    setBusy(true);
    setMsg('');
    try {
      const d = await api<Status>('/api/admin/notifications', { method: 'PUT', body: f });
      setStatus(d);
      setF(d.settings);
      setMsg('Saved ✓');
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setBusy(true);
    setTest(null);
    setMsg('');
    try {
      await api('/api/admin/notifications', { method: 'PUT', body: f });
      setTest(await api<{ email: Result; whatsapp: Result }>('/api/admin/notifications/test', { method: 'POST' }));
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = (k: 'onlineBooking' | 'upiSubmitted' | 'offlineBooking', label: string) => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="h-4 w-4 accent-[#2f3a22]" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />
      {label}
    </label>
  );

  const resultLine = (name: string, r: Result) => (
    <li className={`flex items-start gap-2 ${r.ok ? 'text-[#235e2b] dark:text-[#8fd19a]' : 'text-red-700 dark:text-red-300'}`}>
      <Icon name={r.ok ? 'check' : 'close'} className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{name}: {r.ok ? `sent${r.provider ? ` via ${r.provider}` : ''} — check your ${name === 'Email' ? 'inbox (and spam folder)' : 'WhatsApp'}` : r.error}</span>
    </li>
  );

  return (
    <section className="card space-y-5 p-6 xl:col-span-2" aria-labelledby="alerts-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="alerts-title" className="font-serif text-2xl">Booking alerts to you</h2>
          <p className="mt-1 text-sm text-muted">Every booking — online or offline — is sent to you with all guest details (name, phone, email, dates, guests, add-ons, amounts, UTR, requests).</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip ok={status.emailReady} text={status.emailReady ? 'Email ready' : 'Email not set up'} />
          <Chip ok={Boolean(status.whatsappProvider)} text={status.whatsappProvider ? `WhatsApp ready (${status.whatsappProvider})` : 'WhatsApp not set up'} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="label">Send alerts to email</span>
          <input className="input" type="email" placeholder="you@gmail.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </label>
        <label className="block">
          <span className="label">Send alerts to WhatsApp (+91)</span>
          <input className="input" type="tel" placeholder="98765 43210" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
        </label>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {toggle('onlineBooking', 'New online booking')}
        {toggle('upiSubmitted', 'Guest paid UPI advance (verify UTR)')}
        {toggle('offlineBooking', 'Offline booking added')}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-forest" disabled={busy} onClick={save}>Save alerts</button>
        <button type="button" className="btn-outline" disabled={busy} onClick={sendTest}>{busy ? 'Sending…' : 'Send test alert'}</button>
        {msg && <span className="text-sm text-muted" role="status">{msg}</span>}
      </div>
      {test && <ul className="space-y-1 rounded-2xl bg-ink/5 p-4 text-sm" role="status">{resultLine('Email', test.email)}{resultLine('WhatsApp', test.whatsapp)}</ul>}

      <details className="rounded-2xl border border-ink/10 p-4 text-sm">
        <summary className="cursor-pointer font-semibold">How to set up WhatsApp and email alerts (one time)</summary>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div>
            <p className="font-semibold">WhatsApp — CallMeBot (free, 2 minutes)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
              <li>Save the bot number <b>+34 644 45 70 57</b> in your phone contacts (name it CallMeBot). The number can change — confirm it on <a className="underline" href="https://www.callmebot.com/blog/free-api-whatsapp-messages/" target="_blank" rel="noopener noreferrer">callmebot.com</a>.</li>
              <li>From <b>your</b> WhatsApp, send it: <code className="rounded bg-ink/5 px-1">I allow callmebot to send me messages</code></li>
              <li>It replies with an <b>API key</b>. Put it in <code>.env.local</code> as <code>CALLMEBOT_API_KEY=…</code> (and in Vercel), restart.</li>
              <li>Enter the same WhatsApp number above, Save, then <b>Send test alert</b>.</li>
            </ol>
            <p className="mt-2 text-xs text-muted">For Meta&apos;s official WhatsApp Cloud API instead, see README → Booking alerts.</p>
          </div>
          <div>
            <p className="font-semibold">Email — Resend (free)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
              <li>Sign up at <b>resend.com</b> with the email you want alerts on.</li>
              <li>Create an API key → put it in <code>.env.local</code> as <code>RESEND_API_KEY=…</code>, restart.</li>
              <li>Without your own domain, Resend can only send to <b>your Resend account email</b> — use that address above.</li>
            </ol>
            <p className="mt-2 text-xs text-muted">Sending from: {status.emailFrom}</p>
          </div>
        </div>
      </details>
    </section>
  );
}
