'use client';
import { useCallback, useEffect, useState } from 'react';
import type { GalleryImage, Room, HeroMedia, SiteSettings } from '@/lib/types';
import { Icon } from '@/components/ui/Icon';
import { api, uploadFile } from './api';

const CATS = ['rooms', 'pool', 'lawn', 'dining', 'exterior'] as const;

export function MediaTab() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [hero, setHero] = useState<HeroMedia | null>(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [newCat, setNewCat] = useState<(typeof CATS)[number]>('rooms');
  const [newAlt, setNewAlt] = useState('');
  const [newAltMr, setNewAltMr] = useState('');

  const load = useCallback(async () => {
    const [g, r, s] = await Promise.all([
      api<{ images: GalleryImage[] }>('/api/admin/gallery'),
      api<{ rooms: Room[] }>('/api/admin/rooms'),
      api<{ settings: SiteSettings }>('/api/admin/settings'),
    ]);
    setImages(g.images);
    setRooms(r.rooms);
    setHero(s.settings.hero);
  }, []);
  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [load]);

  const wrap = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setMsg('');
    try {
      await fn();
      setMsg(`${label} ✓`);
      await load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy('');
    }
  };

  const addPhoto = (file: File) =>
    wrap('Photo uploaded', async () => {
      if (newAlt.trim().length < 5) throw new Error('First describe the photo (alt text, at least 5 characters)');
      const up = await uploadFile(file, 'gallery');
      await api('/api/admin/gallery', { method: 'POST', body: { url: up.url, alt: newAlt.trim(), altMr: newAltMr.trim(), category: newCat, width: up.width, height: up.height, sort: images.length + 1 } });
      setNewAlt('');
      setNewAltMr('');
    });

  const replacePhoto = (img: GalleryImage, file: File) =>
    wrap('Photo replaced', async () => {
      const up = await uploadFile(file, 'gallery');
      await api(`/api/admin/gallery/${img.id}`, { method: 'PUT', body: { url: up.url, alt: img.alt, altMr: img.altMr ?? '', category: img.category, width: up.width, height: up.height, sort: img.sort } });
    });

  const updateImage = (img: GalleryImage, patch: Partial<GalleryImage>) =>
    wrap('Photo updated', () => api(`/api/admin/gallery/${img.id}`, { method: 'PUT', body: { url: img.url, alt: img.alt, altMr: img.altMr ?? '', category: img.category, width: img.width ?? undefined, height: img.height ?? undefined, sort: img.sort, ...patch } }).then(() => undefined));

  const saveRoom = (r: Room) =>
    wrap('Tour panel saved', () => api(`/api/admin/rooms/${r.id}`, { method: 'PUT', body: { name: r.name, nameMr: r.nameMr ?? '', tagline: r.tagline ?? '', taglineMr: r.taglineMr ?? '', description: r.description, descriptionMr: r.descriptionMr ?? '', amenities: r.amenities, imageUrl: r.imageUrl, imageAlt: r.imageAlt, sort: r.sort, active: r.active } }).then(() => undefined));

  const uploadHero = (kind: 'videoMp4' | 'videoWebm' | 'videoMobileMp4' | 'poster', file: File) =>
    wrap('Hero media updated', async () => {
      if (!hero) return;
      const up = await uploadFile(file, 'hero');
      const next = { ...hero, [kind]: up.url };
      await api('/api/admin/hero', { method: 'PUT', body: next });
    });

  return (
    <div className="space-y-8">
      {msg && <p className="rounded-xl bg-ink/5 p-3 text-sm" role="status">{msg}</p>}

      <section className="card p-6">
        <h2 className="font-serif text-2xl">Hero video</h2>
        <p className="mt-1 text-sm text-muted">Upload an H.264 MP4 (≤ 1080p, ~5–8 MB; use <code>npm run media:process</code> to compress) and a poster image. WebM and a lighter phone MP4 are optional.</p>
        {hero && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([['videoMp4', 'Main MP4', 'video/mp4'], ['videoWebm', 'WebM (optional)', 'video/webm'], ['videoMobileMp4', 'Phone MP4 (optional)', 'video/mp4'], ['poster', 'Poster image', 'image/jpeg,image/png,image/webp']] as const).map(([k, l, accept]) => (
              <label key={k} className="block rounded-2xl border border-ink/10 p-4">
                <span className="label">{l}</span>
                <span className="block truncate text-xs text-muted">{hero[k] || '—'}</span>
                <input type="file" accept={accept} disabled={!!busy} className="mt-2 text-sm" onChange={(e) => e.target.files?.[0] && uploadHero(k, e.target.files[0])} />
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="card p-6">
        <h2 className="font-serif text-2xl">Gallery photos</h2>
        <div className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl bg-ink/5 p-4">
          <label className="min-w-[240px] flex-1"><span className="label">Describe the photo (alt text)</span><input className="input" value={newAlt} onChange={(e) => setNewAlt(e.target.value)} placeholder="e.g. Pool at sunset with the cottages behind" /></label>
          <label className="min-w-[240px] flex-1"><span className="label">Description in Marathi (optional)</span><input lang="mr" className="input" value={newAltMr} onChange={(e) => setNewAltMr(e.target.value)} placeholder="उदा. सूर्यास्ताच्या वेळी तलाव" /></label>
          <label><span className="label">Area</span>
            <select className="input" value={newCat} onChange={(e) => setNewCat(e.target.value as typeof newCat)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="btn-forest cursor-pointer">
            <Icon name="upload" className="h-4 w-4" /> {busy === 'Photo uploaded' ? 'Uploading…' : 'Upload photo'}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={!!busy} onChange={(e) => e.target.files?.[0] && addPhoto(e.target.files[0])} />
          </label>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((img) => (
            <li key={img.id} className="overflow-hidden rounded-2xl border border-ink/10">
              { }
              <img src={img.url} alt={img.alt} className="aspect-[4/3] w-full object-cover" loading="lazy" />
              <div className="space-y-2 p-3 text-sm">
                <textarea className="input min-h-[60px] !text-xs" defaultValue={img.alt} onBlur={(e) => e.target.value !== img.alt && updateImage(img, { alt: e.target.value })} aria-label="Alt text" />
                <textarea lang="mr" className="input min-h-[50px] !text-xs" defaultValue={img.altMr ?? ''} placeholder="मराठी वर्णन" onBlur={(e) => e.target.value !== (img.altMr ?? '') && updateImage(img, { altMr: e.target.value })} aria-label="Alt text in Marathi" />
                <div className="flex items-center gap-2">
                  <select className="input !py-1.5 !text-xs" defaultValue={img.category} onChange={(e) => updateImage(img, { category: e.target.value as GalleryImage['category'] })} aria-label="Area">{CATS.map((c) => <option key={c}>{c}</option>)}</select>
                  <label className="btn-outline cursor-pointer !px-3 !py-1.5 !text-xs">Replace<input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && replacePhoto(img, e.target.files[0])} /></label>
                  <button type="button" className="rounded-full p-2 text-red-600 hover:bg-red-500/10" aria-label="Delete photo" onClick={() => confirm('Delete this photo?') && wrap('Photo deleted', () => api(`/api/admin/gallery/${img.id}`, { method: 'DELETE' }).then(() => undefined))}><Icon name="trash" className="h-4 w-4" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-6">
        <h2 className="font-serif text-2xl">3D tour panels</h2>
        <p className="mt-1 text-sm text-muted">Each panel in the scroll tour. Pick its photo from the gallery.</p>
        <ul className="mt-4 space-y-4">
          {rooms.map((r, i) => (
            <li key={r.id} className="grid gap-3 rounded-2xl border border-ink/10 p-4 md:grid-cols-[160px_1fr]">
              { }
              <img src={r.imageUrl} alt={r.imageAlt} className="aspect-[4/3] w-full rounded-xl object-cover" />
              <div className="grid gap-2 sm:grid-cols-2">
                <input className="input" value={r.name} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} aria-label="Name" />
                <input className="input" value={r.tagline ?? ''} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, tagline: e.target.value } : x)))} aria-label="Tagline" placeholder="Tagline" />
                <textarea className="input sm:col-span-2" value={r.description} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} aria-label="Description" />
                <input lang="mr" className="input" value={r.nameMr ?? ''} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, nameMr: e.target.value } : x)))} aria-label="Name in Marathi" placeholder="मराठी नाव" />
                <input lang="mr" className="input" value={r.taglineMr ?? ''} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, taglineMr: e.target.value } : x)))} aria-label="Tagline in Marathi" placeholder="मराठी टॅगलाइन" />
                <textarea lang="mr" className="input sm:col-span-2" value={r.descriptionMr ?? ''} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, descriptionMr: e.target.value } : x)))} aria-label="Description in Marathi" placeholder="मराठी वर्णन" />
                <select className="input" value={r.imageUrl} onChange={(e) => { const g = images.find((x) => x.url === e.target.value); setRooms(rooms.map((x, j) => (j === i ? { ...x, imageUrl: e.target.value, imageAlt: g?.alt ?? x.imageAlt } : x))); }} aria-label="Photo">
                  {[...new Set([r.imageUrl, ...images.map((g) => g.url)])].map((u) => <option key={u} value={u}>{images.find((g) => g.url === u)?.alt.slice(0, 60) ?? u}</option>)}
                </select>
                <input className="input" value={r.amenities.join(', ')} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, amenities: e.target.value.split(',').map((a) => a.trim().toLowerCase()).filter(Boolean) } : x)))} aria-label="Amenity icons" title="Icons: pool, kids, garden, photo, parking, bed, fan, wifi, group, games, music, swing, dining, lawn, bonfire" />
                <div className="flex items-center gap-3 text-sm sm:col-span-2">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={r.active} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)))} /> Show in tour</label>
                  <label className="flex items-center gap-2">Order <input className="input !w-20 !py-1" type="number" value={r.sort} onChange={(e) => setRooms(rooms.map((x, j) => (j === i ? { ...x, sort: Number(e.target.value) } : x)))} /></label>
                  <button type="button" className="btn-forest ml-auto !py-2" disabled={!!busy} onClick={() => saveRoom(rooms[i])}>Save</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
