'use client';
import { useEffect, useState } from 'react';
import type { SiteSettings } from '@/lib/types';
import { nightlyPrice } from '@/lib/pricing';
import { api, inr } from './api';
import { NotificationsCard } from './NotificationsCard';
import { UpiCard } from './UpiCard';

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function SettingsTab() {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [msg, setMsg] = useState<Record<string, string>>({});

  useEffect(() => {
    api<{ settings: SiteSettings }>('/api/admin/settings').then((d) => setS(d.settings)).catch((e) => setMsg({ load: e.message }));
  }, []);
  if (!s) return <p className="text-muted">{msg.load ?? 'Loading…'}</p>;

  const save = async (section: keyof SiteSettings, value: unknown = s[section]) => {
    setMsg((m) => ({ ...m, [section]: 'Saving…' }));
    try {
      const d = await api<{ settings: SiteSettings }>('/api/admin/settings', { method: 'PUT', body: { [section]: value } });
      setS(d.settings);
      setMsg((m) => ({ ...m, [section]: 'Saved ✓ — the website updates within a few seconds.' }));
    } catch (e) {
      setMsg((m) => ({ ...m, [section]: (e as Error).message }));
    }
  };
  const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));
  const p = s.pricing;
  const setP = (k: keyof typeof p, v: string) => setS({ ...s, pricing: { ...p, [k]: num(v) } });

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <UpiCard />
      <NotificationsCard />
      <section className="card space-y-4 p-6">
        <h2 className="font-serif text-2xl">Room prices</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Group package (₹ / night)"><input className="input" type="number" value={p.groupPrice} onChange={(e) => setP('groupPrice', e.target.value)} /></Field>
          <Field label="Group size (guests)"><input className="input" type="number" value={p.groupSize} onChange={(e) => setP('groupSize', e.target.value)} /></Field>
          <Field label="Per-person rate (₹)" hint="Used for groups up to the group size"><input className="input" type="number" value={p.perPersonRate} onChange={(e) => setP('perPersonRate', e.target.value)} /></Field>
          <Field label="Extra-person rate (₹)" hint="Each guest beyond the group size"><input className="input" type="number" value={p.extraPersonRate} onChange={(e) => setP('extraPersonRate', e.target.value)} /></Field>
          <Field label="Max guests online"><input className="input" type="number" value={p.maxGuests} onChange={(e) => setP('maxGuests', e.target.value)} /></Field>
          <Field label="Max nights online"><input className="input" type="number" value={p.maxNights} onChange={(e) => setP('maxNights', e.target.value)} /></Field>
          <Field label="Online advance (₹)" hint="Paid by UPI when booking online; the rest is paid at check-in"><input className="input" type="number" value={p.advanceAmount ?? 1000} onChange={(e) => setP('advanceAmount', e.target.value)} /></Field>
        </div>
        <p className="rounded-xl bg-ink/5 p-3 text-xs text-muted">
          Preview per night: 4 guests {inr(nightlyPrice(4, p))} · {p.groupSize} guests {inr(nightlyPrice(Math.max(1, p.groupSize), p))} · {p.groupSize + 4} guests {inr(nightlyPrice(p.groupSize + 4, p))}
        </p>
        <button type="button" className="btn-forest" onClick={() => save('pricing')}>Save prices</button>
        {msg.pricing && <p className="text-sm text-muted">{msg.pricing}</p>}
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-serif text-2xl">Meal add-ons</h2>
        {s.addons.map((a, i) => (
          <div key={i} className="grid grid-cols-[1fr_110px_auto_auto] items-end gap-2">
            <div className="space-y-2">
              <Field label="Label"><input className="input" value={a.label} onChange={(e) => { const x = [...s.addons]; x[i] = { ...a, label: e.target.value }; setS({ ...s, addons: x }); }} /></Field>
              <input lang="mr" className="input" placeholder="मराठी नाव" aria-label="Label in Marathi" value={a.labelMr ?? ''} onChange={(e) => { const x = [...s.addons]; x[i] = { ...a, labelMr: e.target.value }; setS({ ...s, addons: x }); }} />
            </div>
            <Field label="₹ / person"><input className="input" type="number" value={a.pricePerPerson} onChange={(e) => { const x = [...s.addons]; x[i] = { ...a, pricePerPerson: num(e.target.value) }; setS({ ...s, addons: x }); }} /></Field>
            <label className="flex h-[50px] items-center gap-2 text-sm"><input type="checkbox" checked={a.active} onChange={(e) => { const x = [...s.addons]; x[i] = { ...a, active: e.target.checked }; setS({ ...s, addons: x }); }} /> On</label>
            <button type="button" className="h-[50px] px-2 text-sm text-red-600" onClick={() => setS({ ...s, addons: s.addons.filter((_, j) => j !== i) })} aria-label={`Remove ${a.label}`}>✕</button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-outline" onClick={() => setS({ ...s, addons: [...s.addons, { id: `addon-${Date.now().toString(36)}`, label: 'New add-on', pricePerPerson: 0, active: false }] })}>Add add-on</button>
          <button type="button" className="btn-forest" onClick={() => save('addons')}>Save add-ons</button>
        </div>
        <p className="text-xs text-muted">Charged per guest per night.</p>
        {msg.addons && <p className="text-sm text-muted">{msg.addons}</p>}
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-serif text-2xl">Contact details</h2>
        <p className="text-xs text-muted">Shown in the footer, WhatsApp button and emails. Leave blank to hide.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone (+91)"><input className="input" value={s.contact.phone} onChange={(e) => setS({ ...s, contact: { ...s.contact, phone: e.target.value } })} /></Field>
          <Field label="WhatsApp (+91)"><input className="input" value={s.contact.whatsapp} onChange={(e) => setS({ ...s, contact: { ...s.contact, whatsapp: e.target.value } })} /></Field>
          <Field label="Email"><input className="input" value={s.contact.email} onChange={(e) => setS({ ...s, contact: { ...s.contact, email: e.target.value } })} /></Field>
          <Field label="Instagram URL"><input className="input" placeholder="https://instagram.com/…" value={s.contact.instagram} onChange={(e) => setS({ ...s, contact: { ...s.contact, instagram: e.target.value } })} /></Field>
        </div>
        <Field label="Address"><input className="input" value={s.contact.address} onChange={(e) => setS({ ...s, contact: { ...s.contact, address: e.target.value } })} /></Field>
        <button type="button" className="btn-forest" onClick={() => save('contact')}>Save contact</button>
        {msg.contact && <p className="text-sm text-muted">{msg.contact}</p>}
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-serif text-2xl">House rules & policies</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Check-in time"><input className="input" value={s.policies.checkIn} onChange={(e) => setS({ ...s, policies: { ...s.policies, checkIn: e.target.value } })} /></Field>
          <Field label="Check-out time"><input className="input" value={s.policies.checkOut} onChange={(e) => setS({ ...s, policies: { ...s.policies, checkOut: e.target.value } })} /></Field>
        </div>
        <Field label="Cancellation policy"><textarea className="input min-h-[80px]" value={s.policies.cancellation} onChange={(e) => setS({ ...s, policies: { ...s.policies, cancellation: e.target.value } })} /></Field>
        <Field label="House rules (one per line)"><textarea className="input min-h-[140px]" value={s.policies.rules.join('\n')} onChange={(e) => setS({ ...s, policies: { ...s.policies, rules: e.target.value.split('\n') } })} /></Field>
        <Field label="Cancellation policy in Marathi"><textarea lang="mr" className="input min-h-[80px]" value={s.policies.cancellationMr ?? ''} onChange={(e) => setS({ ...s, policies: { ...s.policies, cancellationMr: e.target.value } })} /></Field>
        <Field label="House rules in Marathi (one per line)"><textarea lang="mr" className="input min-h-[140px]" value={(s.policies.rulesMr ?? []).join('\n')} onChange={(e) => setS({ ...s, policies: { ...s.policies, rulesMr: e.target.value.split('\n') } })} /></Field>
        <button type="button" className="btn-forest" onClick={() => save('policies', { ...s.policies, rules: s.policies.rules.map((r) => r.trim()).filter(Boolean), rulesMr: (s.policies.rulesMr ?? []).map((r) => r.trim()).filter(Boolean), cancellationMr: s.policies.cancellationMr ?? '' })}>Save policies</button>
        {msg.policies && <p className="text-sm text-muted">{msg.policies}</p>}
      </section>
    </div>
  );
}

export function AccountTab() {
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [msg, setMsg] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/admin/password', { method: 'POST', body: f });
      setMsg('Password changed ✓ — other sessions have been signed out.');
      setF({ current: '', next: '', confirm: '' });
    } catch (err) {
      setMsg((err as Error).message);
    }
  };
  return (
    <form onSubmit={submit} className="card max-w-md space-y-4 p-6">
      <h2 className="font-serif text-2xl">Change password</h2>
      <Field label="Current password"><input className="input" type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required /></Field>
      <Field label="New password" hint="At least 12 characters with upper-case, lower-case and numbers."><input className="input" type="password" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required /></Field>
      <Field label="Confirm new password"><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} required /></Field>
      <button type="submit" className="btn-forest">Update password</button>
      {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
    </form>
  );
}
