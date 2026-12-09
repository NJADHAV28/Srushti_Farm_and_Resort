'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatINR } from '@/lib/pricing';
import { Icon } from '@/components/ui/Icon';
import { useLocalePath, useT } from '@/components/i18n/I18nProvider';

export type CreatedBooking = {
  id: string;
  bookingCode: string;
  totalAmount: number;
  advanceAmount: number;
  holdExpiresAt: string | null;
  status: string;
};

type Upi = { link: string; qrSvg: string; upiId: string; payeeName: string; amount: number; total: number; balance: number };

function useCountdown(until: string | null) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!until) return;
    const tick = () => setLeft(Math.max(0, new Date(until).getTime() - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [until]);
  return left;
}

/** Pay the ₹1,000 advance by UPI: intent link on phones, QR on laptops, then submit the UTR. */
export function PaymentStep({ booking, onBack }: { booking: CreatedBooking; onBack: () => void }) {
  const router = useRouter();
  const t = useT();
  const pt = t.payment;
  const lp = useLocalePath();
  const [busy, setBusy] = useState(false);
  const [upi, setUpi] = useState<Upi | null>(null);
  const [upiError, setUpiError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [utr, setUtr] = useState('');
  const [mobile, setMobile] = useState(false);
  const left = useCountdown(booking.holdExpiresAt);

  const advance = upi?.amount ?? booking.advanceAmount;
  const balance = upi ? upi.balance : Math.max(0, booking.totalAmount - booking.advanceAmount);

  useEffect(() => {
    setMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches);
    fetch(`/api/payments/upi?bookingId=${booking.id}`)
      .then(async (r) => {
        const d = await r.json();
        if (r.status === 503) throw new Error(pt.notConfigured);
        if (!r.ok) throw new Error(d.error);
        setUpi(d);
      })
      .catch((e) => setUpiError((e as Error).message));
  }, [booking.id, pt.notConfigured]);

  const submitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setBusy(true);
    try {
      const res = await fetch('/api/payments/upi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: booking.id, utr }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(lp(`/booking/${booking.id}`));
    } catch (err) {
      setSubmitError((err as Error).message || t.errors.generic);
      setBusy(false);
    }
  };

  const mm = left != null ? `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}` : null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
          <Icon name="arrowLeft" className="h-4 w-4" /> {pt.back}
        </button>
        <p className="flex items-center gap-2 text-sm">
          <Icon name="clock" className="h-4 w-4 text-accent" />
          {left === 0 ? pt.expired : mm ? <>{pt.held} <b className="tabular-nums">{mm}</b></> : null}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[0.9fr_1.1fr]">
        {/* Amount summary */}
        <div className="flex flex-col rounded-4xl bg-wine-900 p-6 text-cream-50 sm:p-8">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-cream-50 text-wine-950"><Icon name="qr" /></span>
          <h3 className="mt-4 font-serif text-3xl">{pt.title}</h3>
          <p className="mt-2 text-sm text-cream-100/75">{balance > 0 ? pt.advanceIntro(formatINR(advance), formatINR(balance)) : pt.advanceIntroFull(formatINR(advance))}</p>
          <dl className="mt-8 space-y-3 text-sm">
            <div className="flex items-baseline justify-between border-b border-white/10 pb-3">
              <dt className="text-cream-100/70">{pt.advanceNow}</dt>
              <dd className="font-serif text-5xl tabular-nums text-blush-200">{formatINR(advance)}</dd>
            </div>
            <div className="flex justify-between"><dt className="text-cream-100/70">{pt.balanceLater}</dt><dd className="tabular-nums">{formatINR(balance)}</dd></div>
            <div className="flex justify-between"><dt className="text-cream-100/70">{pt.totalStay}</dt><dd className="tabular-nums">{formatINR(booking.totalAmount)}</dd></div>
          </dl>
          <ol className="mt-8 space-y-2 text-sm text-cream-100/80">
            {pt.steps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <p className="mt-auto pt-6 text-xs text-cream-100/50">{pt.bookingId} <b className="text-cream-100/80">{booking.bookingCode}</b></p>
        </div>

        {/* UPI */}
        <div className="card p-6 sm:p-8">
          {upi ? (
            <>
              {mobile ? (
                <>
                  <p className="text-sm text-muted">{pt.upiMobile}</p>
                  <a href={upi.link} className="btn-clay mt-5 w-full !py-4 text-base">{pt.upiApp(formatINR(upi.amount))}</a>
                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer text-muted">{pt.showQr}</summary>
                    <img src={upi.qrSvg} alt={pt.qrAlt(formatINR(upi.amount), upi.payeeName)} className="mx-auto mt-3 h-48 w-48 rounded-2xl bg-white p-2" />
                  </details>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted">{pt.upiDesktop}</p>
                  <img src={upi.qrSvg} alt={pt.qrAlt(formatINR(upi.amount), upi.payeeName)} className="mx-auto mt-5 h-56 w-56 rounded-3xl bg-white p-3 shadow-soft" />
                </>
              )}
              <p className="mt-4 text-center text-xs text-muted">
                {pt.upiId} <b className="select-all text-ink">{upi.upiId}</b> · {pt.note}: <b className="text-ink">{booking.bookingCode}</b>
              </p>
              <form onSubmit={submitUtr} className="mt-6 border-t border-ink/10 pt-6">
                <label htmlFor="utr" className="label">{pt.utrLabel}</label>
                <div className="flex gap-2">
                  <input id="utr" className="input tabular-nums" inputMode="text" autoComplete="off" placeholder={pt.utrPh} value={utr} onChange={(e) => setUtr(e.target.value)} required minLength={10} maxLength={30} />
                  <button type="submit" disabled={busy || utr.trim().length < 10} className="btn-primary shrink-0">{busy ? pt.wait : pt.submit}</button>
                </div>
                <p className="mt-2 text-xs text-muted">{pt.manual}</p>
                {submitError && <p className="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">{submitError}</p>}
              </form>
            </>
          ) : (
            <p className="text-sm text-muted" role={upiError ? 'alert' : 'status'}>{upiError || pt.preparing}</p>
          )}
        </div>
      </div>
    </div>
  );
}
