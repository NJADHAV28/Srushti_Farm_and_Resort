'use client';
import { useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useT } from '@/components/i18n/I18nProvider';

export function ReviewForm({ googleUrl }: { googleUrl: string }) {
  const all = useT();
  const t = all.reviews;
  const [rating, setRating] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const stars = useRef<HTMLFieldSetElement>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!rating) {
      setError(t.chooseRating);
      stars.current?.querySelector('input')?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestName: f.get('guestName'), location: f.get('location'), body: f.get('body'), website: f.get('website'), rating, consent: f.get('consent') === 'on' }),
      });
      if (res.ok) setSent(true);
      else setError(res.status === 429 ? t.tooMany : all.errors.generic);
    } catch {
      setError(all.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="mt-6" role="status">
        <p className="font-serif text-3xl">{t.thanksTitle}</p>
        <p className="mt-2">{t.thanksText}</p>
        <p className="mt-5 text-sm text-muted">{t.thanksGoogle}</p>
        <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="btn-outline mt-2">{t.googleButton}</a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <fieldset ref={stars}>
        <legend className="label">{t.rating}</legend>
        <div className="-ml-1.5 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer rounded-md p-1.5 text-coral-400 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => { setRating(n); setError(''); }} className="sr-only" aria-label={t.starLabel(n)} />
              <Icon name="star" className={`h-9 w-9 ${n <= rating ? 'fill-current' : 'opacity-50'}`} />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label">{t.name}</span><input name="guestName" className="input !text-base" required minLength={2} maxLength={80} autoComplete="name" /></label>
        <label className="block"><span className="label">{t.city}</span><input name="location" className="input !text-base" maxLength={80} autoComplete="address-level2" /></label>
      </div>
      <label className="block"><span className="label">{t.body}</span><textarea name="body" className="input min-h-[130px] !text-base" required minLength={10} maxLength={1200} placeholder={t.bodyHint} /></label>
      {/* hidden from people; only bots fill it */}
      <div className="absolute -left-[9999px]" aria-hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0 accent-[#4f2d0e]" /> <span>{t.consent}</span></label>
      {error && <p className="text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
      <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy}>{busy ? t.sending : t.submit}</button>
    </form>
  );
}
