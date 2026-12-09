'use client';
import { useCallback, useEffect, useState } from 'react';
import type { MenuItem, MenuCategory } from '@/lib/types';
import { MENU_CATEGORIES } from '@/lib/content';
import { Icon } from '@/components/ui/Icon';
import { api, inr, uploadFile } from './api';

type Draft = { name: string; nameMr: string; description: string; descriptionMr: string; category: MenuCategory; price: number; isVeg: boolean; imageUrl: string; available: boolean; sort: number };
const EMPTY: Draft = { name: '', nameMr: '', description: '', descriptionMr: '', category: 'starters', price: 0, isVeg: true, imageUrl: '', available: true, sort: 0 };

export function MenuTab() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [edit, setEdit] = useState<{ id: string | null; d: Draft } | null>(null);
  const [msg, setMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => api<{ items: MenuItem[] }>('/api/admin/menu').then((d) => setItems(d.items)).catch((e) => setMsg(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!edit) return;
    try {
      const body = { ...edit.d, price: Number(edit.d.price), sort: Number(edit.d.sort) };
      if (edit.id) await api(`/api/admin/menu/${edit.id}`, { method: 'PUT', body });
      else await api('/api/admin/menu', { method: 'POST', body });
      setEdit(null);
      setMsg('Saved ✓');
      load();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  const remove = async (m: MenuItem) => {
    if (!confirm(`Delete “${m.name}”?`)) return;
    await api(`/api/admin/menu/${m.id}`, { method: 'DELETE' }).catch((e) => alert(e.message));
    load();
  };
  const toggle = async (m: MenuItem) => {
    await api(`/api/admin/menu/${m.id}`, { method: 'PUT', body: { name: m.name, nameMr: m.nameMr ?? '', description: m.description ?? '', descriptionMr: m.descriptionMr ?? '', category: m.category, price: m.price, isVeg: m.isVeg, imageUrl: m.imageUrl ?? '', available: !m.available, sort: m.sort } }).catch((e) => alert(e.message));
    load();
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted">{items.length} dishes · changes appear on the website within seconds.</p>
        <button type="button" className="btn-forest" onClick={() => setEdit({ id: null, d: EMPTY })}><Icon name="plus" className="h-4 w-4" /> Add dish</button>
      </div>
      {msg && <p className="mb-3 text-sm text-muted">{msg}</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        {MENU_CATEGORIES.map((c) => (
          <section key={c.id} className="card p-5">
            <h3 className="font-serif text-2xl">{c.label}</h3>
            <ul className="mt-3 divide-y divide-ink/10">
              {items.filter((i) => i.category === c.id).map((m) => (
                <li key={m.id} className={`flex items-center gap-3 py-2.5 text-sm ${m.available ? '' : 'opacity-50'}`}>
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${m.isVeg ? 'bg-green-700' : 'bg-red-700'}`} title={m.isVeg ? 'Veg' : 'Non-veg'} />
                  <span className="flex-1">{m.name}{m.nameMr ? <span lang="mr" className="ml-2 text-muted">{m.nameMr}</span> : null}<span className="sr-only">{m.isVeg ? ' (veg)' : ' (non-veg)'}</span></span>
                  <span className="tabular-nums">{inr(m.price)}</span>
                  <button type="button" className="rounded-full px-2 py-1 text-xs hover:bg-ink/5" onClick={() => toggle(m)}>{m.available ? 'Hide' : 'Show'}</button>
                  <button type="button" className="rounded-full p-1.5 hover:bg-ink/5" aria-label={`Edit ${m.name}`} onClick={() => setEdit({ id: m.id, d: { name: m.name, nameMr: m.nameMr ?? '', description: m.description ?? '', descriptionMr: m.descriptionMr ?? '', category: m.category, price: m.price, isVeg: m.isVeg, imageUrl: m.imageUrl ?? '', available: m.available, sort: m.sort } })}><Icon name="edit" className="h-4 w-4" /></button>
                  <button type="button" className="rounded-full p-1.5 text-red-600 hover:bg-red-500/10" aria-label={`Delete ${m.name}`} onClick={() => remove(m)}><Icon name="trash" className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {edit && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Edit dish" onClick={() => setEdit(null)}>
          <div className="w-full max-w-lg space-y-3 rounded-3xl bg-surface p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-serif text-2xl">{edit.id ? 'Edit dish' : 'New dish'}</h3>
            <label className="block"><span className="label">Name</span><input className="input" value={edit.d.name} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, name: e.target.value } })} /></label>
            <label className="block"><span className="label">Name in Marathi (मराठी नाव)</span><input lang="mr" className="input" value={edit.d.nameMr} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, nameMr: e.target.value } })} placeholder="उदा. कांदा भजी" /></label>
            <label className="block"><span className="label">Description</span><input className="input" value={edit.d.description} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, description: e.target.value } })} /></label>
            <label className="block"><span className="label">Description in Marathi</span><input lang="mr" className="input" value={edit.d.descriptionMr} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, descriptionMr: e.target.value } })} /></label>
            <div className="grid grid-cols-3 gap-3">
              <label className="col-span-2 block"><span className="label">Category</span>
                <select className="input" value={edit.d.category} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, category: e.target.value as MenuCategory } })}>
                  {MENU_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>
              <label className="block"><span className="label">Price ₹</span><input className="input" type="number" min={0} value={edit.d.price} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, price: Number(e.target.value) } })} /></label>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="radio" checked={edit.d.isVeg} onChange={() => setEdit({ ...edit, d: { ...edit.d, isVeg: true } })} /> Veg</label>
              <label className="flex items-center gap-2"><input type="radio" checked={!edit.d.isVeg} onChange={() => setEdit({ ...edit, d: { ...edit.d, isVeg: false } })} /> Non-veg</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={edit.d.available} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, available: e.target.checked } })} /> Available</label>
              <label className="flex items-center gap-2">Order <input className="input !w-20 !py-1" type="number" value={edit.d.sort} onChange={(e) => setEdit({ ...edit, d: { ...edit.d, sort: Number(e.target.value) } })} /></label>
            </div>
            <label className="block"><span className="label">Photo (optional)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try { const r = await uploadFile(f, 'menu'); setEdit((x) => x && { ...x, d: { ...x.d, imageUrl: r.url } }); } catch (err) { alert((err as Error).message); } finally { setUploading(false); }
              }} />
              {edit.d.imageUrl && <span className="mt-1 block truncate text-xs text-muted">{edit.d.imageUrl} <button type="button" className="text-red-600" onClick={() => setEdit({ ...edit, d: { ...edit.d, imageUrl: '' } })}>remove</button></span>}
            </label>
            <div className="flex gap-2 pt-2">
              <button type="button" className="btn-forest" disabled={uploading} onClick={save}>Save</button>
              <button type="button" className="btn-outline" onClick={() => setEdit(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
