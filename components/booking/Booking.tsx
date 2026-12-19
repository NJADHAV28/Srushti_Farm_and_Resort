'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { addDays, formatDate, nightsBetween, todayIST } from '@/lib/dates';
import { formatINR, quoteStay, type Addon, type PricingConfig, type Quote } from '@/lib/pricing';
import { bookingCreateSchema } from '@/lib/validation';
import type { Policies } from '@/lib/types';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { CountUp } from '@/components/ui/CountUp';
import { useLang, useT, useLocalePath } from '@/components/i18n/I18nProvider';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { PaymentStep, type CreatedBooking } from './PaymentStep';

type Step = 'details' | 'summary' | 'payment';
const STEP_IDS: Step[] = ['details', 'summary', 'payment'];

export type BookingInitial = { checkIn: string | null; checkOut: string | null; guests: number | null; room: string | null };

export function Booking({
  pricing,
  addons,
  policies,
  initial,
  standalone = false,
}: {
  pricing: PricingConfig;
  addons: Addon[];
  policies: Policies;
  initial?: BookingInitial;
  /** true on the dedicated /book page (renders the page heading as <h1>) */
  standalone?: boolean;
}) {
  const t = useT();
  const b = t.booking;
  const lp = useLocalePath();
  const lang = useLang();
  const fmt = (iso: string) => formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' }, lang);
  const today = todayIST();
  const [step, setStep] = useState<Step>('details');
  const [avail, setAvail] = useState<{ booked: Set<string>; blocked: Set<string> }>({ booked: new Set(), blocked: new Set() });
  const [loadingAvail, setLoadingAvail] = useState(true);
  const [availError, setAvailError] = useState('');
  const [checkIn, setCheckIn] = useState<string | null>(initial?.checkIn && initial.checkIn >= today ? initial.checkIn : null);
  const [checkOut, setCheckOut] = useState<string | null>(initial?.checkIn && initial.checkIn >= today ? initial.checkOut : null);
  const [calMsg, setCalMsg] = useState('');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    guests: initial?.guests ?? pricing.groupSize,
    addons: [] as string[],
    specialRequests: initial?.room ? b.interested(initial.room) : '',
    website: '',
    // Never pre-ticked: the guest must agree themselves.
    consent: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [created, setCreated] = useState<{ booking: CreatedBooking; quote: Quote } | null>(null);

  const loadAvailability = useCallback(async () => {
    setLoadingAvail(true);
    try {
      const res = await fetch(`/api/availability?from=${today}&to=${addDays(today, 400)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAvail({ booked: new Set(data.booked), blocked: new Set(data.blocked) });
      setAvailError('');
    } catch {
      setAvailError(b.availError);
    } finally {
      setLoadingAvail(false);
    }
  }, [today, b.availError]);

  useEffect(() => {
    loadAvailability();
    // Refresh when the guest returns to the tab so the calendar stays real-time.
    const onFocus = () => document.visibilityState === 'visible' && loadAvailability();
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, [loadAvailability]);

  // Pre-filled dates (from a shared link / the price calculator) must still be free: once live
  // availability arrives, drop any part of the range that is booked or blocked.
  useEffect(() => {
    if (loadingAvail || !checkIn) return;
    const taken = (d: string) => avail.booked.has(d) || avail.blocked.has(d);
    if (taken(checkIn)) {
      setCheckIn(null);
      setCheckOut(null);
      setCalMsg(b.alreadyBooked);
      return;
    }
    if (checkOut) {
      for (let d = checkIn; d < checkOut; d = addDays(d, 1)) {
        if (taken(d)) {
          setCheckOut(null);
          setCalMsg(b.rangeTaken);
          return;
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-validate when availability changes
  }, [loadingAvail, avail]);

  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const liveQuote = useMemo(() => (nights > 0 ? quoteStay(form.guests, nights, pricing, form.addons, addons) : null), [nights, form.guests, form.addons, pricing, addons]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    const payload = { ...form, checkIn: checkIn ?? '', checkOut: checkOut ?? '' };
    const parsed = bookingCreateSchema.safeParse(payload);
    if (!parsed.success || !checkIn || !checkOut) {
      const fe: Record<string, string> = {};
      if (!parsed.success) for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
      if (!checkIn || !checkOut) fe.dates = b.selectDates;
      setErrors(fe);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === 'DATES_UNAVAILABLE') {
          setCheckIn(null);
          setCheckOut(null);
          loadAvailability();
        }
        if (data.issues) setErrors(Object.fromEntries(Object.entries(data.issues as Record<string, string[]>).map(([k, v]) => [k, v[0]])));
        throw new Error(data.error ?? t.errors.generic);
      }
      setCreated(data);
      setStep('summary');
      document.getElementById('booking')?.scrollIntoView({ block: 'start' });
    } catch (err) {
      setServerError((err as Error).message || t.errors.generic);
    } finally {
      setSubmitting(false);
    }
  };

  const err = (k: string) => (errors[k] ? <p className="mt-1 text-xs text-red-700 dark:text-red-300" id={`${k}-err`}>{errors[k]}</p> : null);
  const stepIndex = STEP_IDS.indexOf(step);

  return (
    <section id="booking" className={`section ${standalone ? '!pt-12' : 'bg-paper/60'}`} aria-labelledby="booking-title">
      <div className="container-x">
        <div className="grid items-end gap-6 lg:grid-cols-[1fr_auto]">
          <Reveal>
            <p className="eyebrow">{b.eyebrow}</p>
            {standalone ? (
              <h1 id="booking-title" className="h-display mt-3 text-4xl sm:text-5xl">{b.title}</h1>
            ) : (
              <h2 id="booking-title" className="h-display mt-3 text-4xl sm:text-5xl">{b.title}</h2>
            )}
            <p className="mt-5 max-w-xl text-muted">{b.intro(policies.checkIn, policies.checkOut)}</p>
          </Reveal>
          <ol className="flex flex-wrap items-center gap-2 text-sm" aria-label={b.progress}>
            {STEP_IDS.map((s, i) => (
              <li key={s} className="flex items-center gap-2" aria-current={s === step ? 'step' : undefined}>
                <span className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold transition ${i <= stepIndex ? 'bg-wine-900 text-cream-50 dark:bg-blush-200 dark:text-wine-950' : 'border border-ink/20 text-muted'}`}>
                  {i < stepIndex ? <Icon name="check" className="h-4 w-4" /> : i + 1}
                </span>
                <span className={i === stepIndex ? 'font-semibold' : 'text-muted'}>{b.steps[i]}</span>
                {i < STEP_IDS.length - 1 && <span className="mx-1 h-px w-5 bg-ink/20 sm:w-8" />}
              </li>
            ))}
          </ol>
        </div>

        <AnimatePresence mode="wait">
          {step === 'details' && (
            <motion.form key="details" onSubmit={submit} noValidate initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="mt-12 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
              <div className="card p-5 sm:p-8">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-3xl">{b.chooseDates}</h3>
                  {checkIn && (
                    <button type="button" className="text-sm font-semibold text-accent underline-offset-4 hover:underline" onClick={() => { setCheckIn(null); setCheckOut(null); }}>
                      {b.clear}
                    </button>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted">
                  {checkIn && checkOut ? b.datesSel(fmt(checkIn), fmt(checkOut), nights) : checkIn ? b.pickOut(fmt(checkIn)) : b.pickIn}
                </p>
                <div className="mt-6">
                  <AvailabilityCalendar
                    today={today}
                    booked={avail.booked}
                    blocked={avail.blocked}
                    checkIn={checkIn}
                    checkOut={checkOut}
                    maxNights={pricing.maxNights}
                    loading={loadingAvail}
                    onChange={(a, c, msg) => {
                      setCheckIn(a);
                      setCheckOut(c);
                      setCalMsg(msg ?? '');
                      setErrors((x) => ({ ...x, dates: '' }));
                    }}
                  />
                </div>
                <p className="mt-3 min-h-[1.25rem] text-sm text-red-700 dark:text-red-300" role="status">{calMsg || errors.dates || availError}</p>
              </div>

              <div className="card space-y-4 p-5 sm:p-8">
                <h3 className="font-serif text-3xl">{b.guestDetails}</h3>
                <div>
                  <label htmlFor="b-name" className="label">{b.name}</label>
                  <input id="b-name" className="input" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-err' : undefined} required />
                  {err('name')}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="b-phone" className="label">{b.mobile}</label>
                    <div className="flex">
                      <span className="grid place-items-center rounded-l-2xl border border-r-0 border-ink/15 bg-ink/5 px-3 text-sm text-muted">+91</span>
                      <input id="b-phone" className="input !rounded-l-none" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" value={form.phone} onChange={(e) => set('phone', e.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-err' : undefined} required />
                    </div>
                    {err('phone')}
                  </div>
                  <div>
                    <label htmlFor="b-email" className="label">{b.email}</label>
                    <input id="b-email" className="input" type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-err' : undefined} required />
                    {err('email')}
                  </div>
                </div>
                <div>
                  <span className="label" id="guests-label">{b.guests}</span>
                  <div className="flex flex-wrap items-center gap-3" role="group" aria-labelledby="guests-label">
                    <button type="button" className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 hover:border-ink" onClick={() => set('guests', Math.max(1, form.guests - 1))} aria-label={b.fewer}><Icon name="minus" className="h-4 w-4" /></button>
                    <input className="input w-20 text-center tabular-nums" type="number" min={1} max={pricing.maxGuests} value={form.guests} onChange={(e) => set('guests', Math.max(1, Math.min(pricing.maxGuests, Number(e.target.value) || 1)))} aria-label={b.guestsCount} />
                    <button type="button" className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 hover:border-ink" onClick={() => set('guests', Math.min(pricing.maxGuests, form.guests + 1))} aria-label={b.more}><Icon name="plus" className="h-4 w-4" /></button>
                    <span className="text-xs text-muted">{form.guests <= pricing.groupSize ? b.groupCovers(pricing.groupSize) : b.extraCount(form.guests - pricing.groupSize, formatINR(pricing.extraPersonRate))}</span>
                  </div>
                </div>
                {addons.length > 0 && (
                  <fieldset>
                    <legend className="label">{b.extras}</legend>
                    <div className="grid gap-2">
                      {addons.map((a) => (
                        <label key={a.id} className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-ink/10 px-4 py-3 text-sm transition has-[:checked]:border-wine-700 has-[:checked]:bg-blush-200/50 dark:has-[:checked]:bg-wine-800">
                          <span className="flex items-center gap-3">
                            <input type="checkbox" className="h-4 w-4 accent-[#4f2d0e]" checked={form.addons.includes(a.id)} onChange={(e) => set('addons', e.target.checked ? [...form.addons, a.id] : form.addons.filter((x) => x !== a.id))} />
                            {lang === 'mr' && a.labelMr ? a.labelMr : a.label}
                          </span>
                          <span className="tabular-nums text-muted">{formatINR(a.pricePerPerson)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <div>
                  <label htmlFor="b-req" className="label">{b.requests}</label>
                  <textarea id="b-req" className="input min-h-[90px]" maxLength={1000} value={form.specialRequests} onChange={(e) => set('specialRequests', e.target.value)} placeholder={b.requestsPh} />
                </div>
                <div>
                  <label htmlFor="b-consent" className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                    <input
                      id="b-consent"
                      type="checkbox"
                      className="mt-1 h-5 w-5 shrink-0 accent-wine-700"
                      checked={form.consent}
                      onChange={(e) => set('consent', e.target.checked)}
                      aria-invalid={Boolean(errors.consent)}
                      aria-describedby={errors.consent ? 'b-consent-err' : 'b-consent-note'}
                    />
                    <span>
                      {(() => {
                        const [a, , c, , e] = t.legal.consent('', '');
                        return (
                          <>
                            {a}
                            <a href={lp('/terms')} target="_blank" rel="noopener" className="font-semibold underline underline-offset-2">{t.legal.terms}</a>
                            {c}
                            <a href={lp('/privacy')} target="_blank" rel="noopener" className="font-semibold underline underline-offset-2">{t.legal.privacy}</a>
                            {e}
                          </>
                        );
                      })()}
                    </span>
                  </label>
                  <p id="b-consent-note" className="mt-1.5 pl-8 text-xs text-muted">{t.legal.consentNote}</p>
                  {errors.consent && <p id="b-consent-err" className="mt-1 pl-8 text-sm text-red-700 dark:text-red-300" role="alert">{errors.consent}</p>}
                </div>
                {/* Honeypot — invisible to people, bots fill it */}
                <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" value={form.website} onChange={(e) => set('website', e.target.value)} aria-hidden />

                <div className="rounded-3xl bg-wine-900 p-5 text-cream-50">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-widest2 text-blush-300">{b.total}</p>
                      <CountUp value={liveQuote?.total ?? 0} className="font-serif text-4xl tabular-nums" />
                    </div>
                    {liveQuote && (
                      <p className="text-right text-xs text-cream-100/70">
                        {b.perNightTimes(formatINR(liveQuote.perNight), liveQuote.nights)}
                        {liveQuote.addonsTotal ? b.plusExtras(formatINR(liveQuote.addonsTotal)) : ''}
                        <br />
                        <span className="font-semibold text-blush-200">{t.payment.advanceNow}: {formatINR(liveQuote.advance)}</span>
                      </p>
                    )}
                  </div>
                  <button type="submit" disabled={submitting} className="btn-cream group mt-4 w-full">
                    {submitting ? b.checking : b.continue}
                    <span className="btn-dot !bg-wine-900 !text-cream-50"><Icon name="arrow" className="h-3.5 w-3.5" /></span>
                  </button>
                  {serverError && <p className="mt-3 text-sm text-coral-200" role="alert">{serverError}</p>}
                </div>
              </div>
            </motion.form>
          )}

          {step === 'summary' && created && (
            <motion.div key="summary" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="card mx-auto mt-12 max-w-2xl p-6 sm:p-10">
              <p className="eyebrow">{b.bookingId} {created.booking.bookingCode}</p>
              <h3 className="mt-3 font-serif text-4xl">{b.summary}</h3>
              <dl className="mt-6 divide-y divide-ink/10 text-sm">
                <div className="flex justify-between gap-4 py-3"><dt className="text-muted">{b.dates}</dt><dd>{checkIn && fmt(checkIn)} → {checkOut && fmt(checkOut)}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="text-muted">{b.guests}</dt><dd>{created.quote.guests}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="text-muted">{b.stay(formatINR(created.quote.perNight), created.quote.nights)}</dt><dd className="tabular-nums">{formatINR(created.quote.roomTotal)}</dd></div>
                {created.quote.addons.map((a) => {
                  const label = lang === 'mr' ? addons.find((x) => x.id === a.id)?.labelMr || a.label : a.label;
                  return <div key={a.id} className="flex justify-between gap-4 py-3"><dt className="text-muted">{label}</dt><dd className="tabular-nums">{formatINR(a.amount)}</dd></div>;
                })}
                <div className="flex justify-between gap-4 py-3"><dt className="font-semibold">{t.payment.totalStay}</dt><dd className="tabular-nums font-semibold">{formatINR(created.quote.total)}</dd></div>
                <div className="flex justify-between gap-4 py-3"><dt className="text-muted">{t.payment.balanceLater}</dt><dd className="tabular-nums">{formatINR(created.quote.balance)}</dd></div>
                <div className="flex items-baseline justify-between gap-4 py-4"><dt className="font-semibold">{t.payment.advanceNow} · UPI</dt><dd className="font-serif text-5xl tabular-nums">{formatINR(created.quote.advance)}</dd></div>
              </dl>
              <p className="mt-2 flex items-start gap-2 text-xs text-muted"><Icon name="shield" className="h-4 w-4 shrink-0" /> {b.verified} {lang === 'mr' && policies.cancellationMr ? policies.cancellationMr : policies.cancellation}</p>
              <button type="button" className="btn-primary group mt-6" onClick={() => setStep('payment')}>
                {b.proceed}
                <span className="btn-dot"><Icon name="arrow" className="h-3.5 w-3.5" /></span>
              </button>
            </motion.div>
          )}

          {step === 'payment' && created && (
            <motion.div key="payment" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="mt-12">
              <PaymentStep booking={created.booking} onBack={() => setStep('summary')} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
