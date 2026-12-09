'use client';
import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Icon } from '@/components/ui/Icon';

/**
 * The direct booking link to send to customers. It opens the booking page (/book or /mr/book),
 * optionally pre-filled with dates and guests.
 */
export function ShareBookingLink({ compact = false }: { compact?: boolean }) {
  const [origin, setOrigin] = useState('');
  const [lang, setLang] = useState<'en' | 'mr'>('en');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState('');
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState('');
  const [showOptions, setShowOptions] = useState(!compact);

  useEffect(() => setOrigin(window.location.origin), []);

  const link = useMemo(() => {
    if (!origin) return '';
    const u = new URL(lang === 'mr' ? '/mr/book' : '/book', origin);
    if (checkIn) u.searchParams.set('in', checkIn);
    if (checkIn && checkOut && checkOut > checkIn) u.searchParams.set('out', checkOut);
    if (guests && Number(guests) > 0) u.searchParams.set('guests', String(Math.round(Number(guests))));
    return u.toString();
  }, [origin, lang, checkIn, checkOut, guests]);

  useEffect(() => {
    if (!link) return;
    QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: '#212a18', light: '#ffffff' } }).then(setQr).catch(() => setQr(''));
  }, [link]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = link;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const waText =
    lang === 'mr'
      ? `नमस्कार! सृष्टी फार्म अँड रिसॉर्टमध्ये तुमचा मुक्काम इथे बुक करा: ${link}`
      : `Hi! You can book your stay at Srushti Farm & Resort here: ${link}`;

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="share-link-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="share-link-title" className="flex items-center gap-2 font-semibold"><Icon name="calendar" className="h-4 w-4" /> Booking link for customers</h2>
          <p className="mt-1 text-sm text-muted">Send this link — it opens the booking page directly (calendar → details → ₹ advance by UPI).</p>
        </div>
        <div className="flex rounded-full border border-ink/15 p-0.5 text-xs font-semibold" role="group" aria-label="Link language">
          {(['en', 'mr'] as const).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} className={`rounded-full px-3 py-1.5 ${lang === l ? 'bg-ink text-bg' : ''}`}>
              {l === 'en' ? 'English' : 'मराठी'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_auto]">
        <div>
          <div className="flex gap-2">
            <input readOnly value={link} className="input font-mono !text-xs" aria-label="Booking link" onFocus={(e) => e.target.select()} />
            <button type="button" onClick={copy} className="btn-forest shrink-0 !px-4">
              <Icon name={copied ? 'check' : 'download'} className="h-4 w-4" /> {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={link} target="_blank" rel="noopener noreferrer" className="btn-outline !py-2 text-xs">Open</a>
            <a href={`https://wa.me/?text=${encodeURIComponent(waText)}`} target="_blank" rel="noopener noreferrer" className="btn !py-2 bg-[#25D366] text-xs text-white hover:brightness-110">Send on WhatsApp</a>
            {qr && <a href={qr} download={`srushti-booking-qr-${lang}.png`} className="btn-outline !py-2 text-xs">Download QR</a>}
            {compact && (
              <button type="button" onClick={() => setShowOptions((s) => !s)} className="btn-outline !py-2 text-xs" aria-expanded={showOptions}>
                {showOptions ? 'Hide' : 'Pre-fill dates / guests'}
              </button>
            )}
          </div>
          {showOptions && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              <label><span className="label">Check-in</span><input type="date" className="input !py-2" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></label>
              <label><span className="label">Check-out</span><input type="date" className="input !py-2" min={checkIn || undefined} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} /></label>
              <label><span className="label">Guests</span><input type="number" min={1} className="input !py-2" value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="10" /></label>
            </div>
          )}
        </div>
        {qr && <img src={qr} alt="QR code of the booking link" className="h-32 w-32 justify-self-center rounded-2xl border border-ink/10 bg-white p-1.5 lg:justify-self-end" />}
      </div>
    </section>
  );
}
