'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { SITE } from '@/lib/content';
import { siteUrl } from '@/lib/placeholder';
import type { SiteSettings } from '@/lib/types';
import { api } from './api';

type Kind = 'google' | 'website';
const POSTER: Record<Kind, { title: string; en: string; mr: string }> = {
  google: { title: 'Google Maps reviews', en: 'Review us on Google', mr: 'Google वर तुमचा अभिप्राय लिहा' },
  website: { title: 'Website reviews', en: 'Review us on our website', mr: 'आमच्या वेबसाइटवर तुमचा अभिप्राय लिहा' },
};

/** Addresses that only work on this computer or Wi-Fi: a printed code for them would be useless. */
const isLocal = (url: string) => {
  try {
    const h = new URL(url).hostname;
    return h === 'localhost' || h.endsWith('.local') || /^(127|10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(h) || h === '[::1]';
  } catch {
    return true;
  }
};

/** Two QR codes to print and put up at the farm: Google Maps review and website review. */
export function ReviewQrCards() {
  const [links, setLinks] = useState<Record<Kind, string> | null>(null);
  const [qr, setQr] = useState<Partial<Record<Kind, string>>>({});
  const [draft, setDraft] = useState('');
  const [msg, setMsg] = useState('');
  const [printing, setPrinting] = useState<Kind[]>([]);

  useEffect(() => {
    api<{ settings: SiteSettings }>('/api/admin/settings')
      .then(({ settings }) => {
        const set = siteUrl();
        const site = isLocal(set) ? window.location.origin : set;
        setLinks({ google: settings.reviews.googleUrl, website: `${site}/review` });
        setDraft(settings.reviews.googleUrl);
      })
      .catch((e) => setMsg((e as Error).message));
  }, []);

  useEffect(() => {
    if (!links) return;
    let live = true;
    const draw = (v: string) => QRCode.toString(v, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }).then((s) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`);
    Promise.all([draw(links.google), draw(links.website)])
      .then(([google, website]) => live && setQr({ google, website }))
      .catch(() => live && setMsg('Could not draw the QR codes.'));
    return () => {
      live = false;
    };
  }, [links]);

  // The poster is rendered first, then the print window opens; it is removed again afterwards.
  useEffect(() => {
    if (!printing.length) return;
    let live = true;
    const done = () => setPrinting([]);
    window.addEventListener('afterprint', done);
    const images = Array.from(document.querySelectorAll<HTMLImageElement>('.print-sheet img'));
    void Promise.all(images.map((i) => i.decode().catch(() => {}))).then(() => live && window.print());
    return () => {
      live = false;
      window.removeEventListener('afterprint', done);
    };
  }, [printing]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('Saving…');
    try {
      const { settings } = await api<{ settings: SiteSettings }>('/api/admin/settings', { method: 'PUT', body: { reviews: { googleUrl: draft.trim() } } });
      setLinks((l) => l && { ...l, google: settings.reviews.googleUrl });
      setMsg('Saved ✓ The Google QR code now uses this link. Print it again if you already put one up.');
    } catch (err) {
      setMsg((err as Error).message);
    }
  };

  const download = async (kind: Kind) => {
    if (!links) return;
    const a = document.createElement('a');
    a.href = await QRCode.toDataURL(links[kind], { margin: 4, width: 1400, errorCorrectionLevel: 'M' });
    a.download = `srushti-${kind}-review-qr.png`;
    a.click();
  };

  if (!links) return <p className="text-sm text-muted">{msg || 'Loading…'}</p>;
  const local = isLocal(links.website);

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="review-qr-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="review-qr-title" className="font-serif text-2xl">QR codes to print</h2>
          <p className="mt-1 text-sm text-muted">Put them at reception, in the rooms or on the dining table. Guests scan one and write a review.</p>
        </div>
        <button type="button" className="btn-forest" disabled={local || !qr.website} onClick={() => setPrinting(['google', 'website'])}>Print both on one page</button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {(['google', 'website'] as Kind[]).map((k) => {
          const blocked = k === 'website' && local;
          return (
            <div key={k} id={`qr-${k}`} className="flex gap-4 rounded-lg border border-ink/10 p-4">
              {qr[k] ? <img src={qr[k]} alt={`QR code: ${POSTER[k].title}`} className="h-32 w-32 shrink-0 self-start rounded bg-white" /> : <div className="h-32 w-32 shrink-0 rounded bg-ink/5" />}
              <div className="min-w-0">
                <h3 className="font-semibold">{POSTER[k].title}</h3>
                <a href={links[k]} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-xs text-muted underline">{links[k]}</a>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="btn-outline !px-4 !py-2 !text-xs" disabled={blocked || !qr[k]} onClick={() => setPrinting([k])}>Print</button>
                  <button type="button" className="btn-outline !px-4 !py-2 !text-xs" disabled={blocked || !qr[k]} onClick={() => download(k)}>Download</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {local && (
        <p className="mt-4 rounded-lg bg-peach-300/40 p-3 text-sm text-wine-900 dark:text-peach-200" role="status">
          The website QR code cannot be printed yet: its address only works on this computer or Wi-Fi. Put your real address in NEXT_PUBLIC_SITE_URL, or open this page on the live website. The Google QR code is ready to print now.
        </p>
      )}

      <form onSubmit={save} className="mt-5 border-t border-ink/10 pt-5">
        <label className="block">
          <span className="label">Google review link</span>
          <input id="google-review-url" className="input" type="url" required value={draft} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <p className="mt-1 text-xs text-muted">Already set to your Google Maps listing. To use another link: Google Business Profile → Ask for reviews → copy the link.</p>
        <button type="submit" className="btn-outline mt-3" disabled={draft.trim() === links.google}>Save link</button>
        {msg && <p className="mt-2 text-sm text-muted" role="status">{msg}</p>}
      </form>

      {printing.length > 0 &&
        createPortal(
          <div className={`print-sheet ${printing.length > 1 ? 'print-two' : ''}`}>
            {printing.map((k) => (
              <div key={k} className="print-poster">
                <p className="print-name">{SITE.name}</p>
                <p className="print-title">{POSTER[k].en}</p>
                <p lang="mr" className="print-title-mr">{POSTER[k].mr}</p>
                <img src={qr[k]} alt="" />
                <p className="print-hint">Scan with your phone camera · फोनच्या कॅमेऱ्याने स्कॅन करा</p>
                {k === 'website' && <p className="print-link">{links.website.replace(/^https?:\/\//, '')}</p>}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </section>
  );
}
