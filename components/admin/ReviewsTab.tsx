'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Testimonial } from '@/lib/types';
import { Icon } from '@/components/ui/Icon';
import { api } from './api';
import { ReviewQrCards } from './ReviewQrCards';

const EMPTY = { guestName: '', location: '', rating: 5, body: '', bodyMr: '', stayDate: '', published: true };

export function ReviewsTab() {
  const [list, setList] = useState<Testimonial[]>([]);
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState('');
  const load = useCallback(() => api<{ testimonials: Testimonial[] }>('/api/admin/testimonials').then((d) => setList(d.testimonials)), []);
  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/admin/testimonials', { method: 'POST', body: f });
      setF(EMPTY);
      setMsg('Review added ✓');
      load();
    } catch (err) {
      setMsg((err as Error).message);
    }
  };

  const waiting = list.filter((t) => t.pending).length;
  const act = (p: Promise<unknown>) => p.then(load).catch((e) => setMsg((e as Error).message));

  return (
    <div className="space-y-6">
    <ReviewQrCards />
    <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
      <form onSubmit={add} className="card h-fit space-y-3 p-6">
        <h2 className="font-serif text-2xl">Add a guest review</h2>
        <p className="rounded-xl bg-gold-400/15 p-3 text-xs">Only add genuine reviews from real guests (e.g. copied from Google / WhatsApp with their permission). Reviews guests send on the website appear in the list and stay private until you publish them.</p>
        <label className="block"><span className="label">Guest name</span><input className="input" required value={f.guestName} onChange={(e) => setF({ ...f, guestName: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">From (city)</span><input className="input" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></label>
          <label className="block"><span className="label">Stay date</span><input className="input" type="date" value={f.stayDate} onChange={(e) => setF({ ...f, stayDate: e.target.value })} /></label>
        </div>
        <fieldset>
          <legend className="label">Rating</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} onClick={() => setF({ ...f, rating: n })} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={f.rating === n} className="text-gold-500">
                <Icon name="star" className={`h-7 w-7 ${n <= f.rating ? 'fill-current' : 'opacity-30'}`} />
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block"><span className="label">Review</span><textarea className="input min-h-[120px]" required minLength={10} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></label>
        <label className="block"><span className="label">Review in Marathi (optional)</span><textarea lang="mr" className="input min-h-[90px]" value={f.bodyMr} onChange={(e) => setF({ ...f, bodyMr: e.target.value })} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} /> Publish now</label>
        <button type="submit" className="btn-forest">Add review</button>
        {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
      </form>

      <ul className="space-y-3">
        {waiting > 0 && <li className="rounded-lg bg-peach-300/40 p-4 text-sm text-wine-900 dark:text-peach-200"><b>{waiting}</b> new review{waiting > 1 ? 's' : ''} from guests. Publish to show on the website.</li>}
        {!list.length && <li className="card p-6 text-sm text-muted">No reviews yet.</li>}
        {list.map((t) => (
          <li key={t.id} className={`card p-5 ${t.pending ? 'border-coral-400' : t.published ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{t.guestName} <span className="text-gold-500">{'★'.repeat(t.rating)}</span></p>
                <p className="text-xs text-muted">{[t.location, t.stayDate].filter(Boolean).join(' · ')}{t.source === 'website' ? `${t.location ? ' · ' : ''}sent on the website` : ''}{t.pending ? ' · waiting for you' : t.published ? '' : ' · hidden'}</p>
              </div>
              <div className="flex gap-1">
                <button type="button" className="btn-outline !px-3 !py-1.5 !text-xs" onClick={() => act(api(`/api/admin/testimonials/${t.id}`, { method: 'PATCH', body: { published: !t.published } }))}>{t.published ? 'Hide' : 'Publish'}</button>
                <button type="button" className="rounded-full p-2 text-red-600 hover:bg-red-500/10" aria-label="Delete review" onClick={() => confirm('Delete this review?') && act(api(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' }))}><Icon name="trash" className="h-4 w-4" /></button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm">{t.body}</p>
          </li>
        ))}
      </ul>
    </div>
    </div>
  );
}
