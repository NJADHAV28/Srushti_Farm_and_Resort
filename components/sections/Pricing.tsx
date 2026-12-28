'use client';
import { useEffect, useMemo, useState } from 'react';
import { formatINR, quoteStay, type PricingConfig } from '@/lib/pricing';
import { addDays, nightsBetween, todayIST } from '@/lib/dates';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { CountUp } from '@/components/ui/CountUp';
import { Magnetic } from '@/components/ui/Magnetic';
import { useLocalePath, useT } from '@/components/i18n/I18nProvider';

export function Pricing({ pricing }: { pricing: PricingConfig }) {
  const t = useT();
  const lp = useLocalePath();
  const router = useRouter();
  const p = t.pricing;
  const [guests, setGuests] = useState(pricing.groupSize);
  // Filled in the browser: the page is cached, so a date rendered on the server could be days old.
  const [today, setToday] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  useEffect(() => {
    const now = todayIST();
    setToday(now);
    setCheckIn(addDays(now, 7));
    setCheckOut(addDays(now, 8));
  }, []);

  const nights = checkIn && checkOut ? Math.max(1, nightsBetween(checkIn, checkOut) || 1) : 1;
  const quote = useMemo(() => quoteStay(guests, Math.min(nights, pricing.maxNights), pricing), [guests, nights, pricing]);

  const plans = [
    { name: p.group.name, price: pricing.groupPrice, unit: p.perNight, blurb: p.group.blurb(pricing.groupSize), points: p.groupPoints, featured: true },
    {
      name: p.extra.name, price: pricing.extraPersonRate, unit: p.perPersonNight, blurb: p.extra.blurb(pricing.groupSize),
      points: [p.extraPoint(pricing.groupSize + 4, formatINR(pricing.groupPrice + 4 * pricing.extraPersonRate)), p.sameAccess, p.upTo(pricing.maxGuests)],
    },
    {
      name: p.single.name, price: pricing.perPersonRate, unit: p.perPersonNight, blurb: p.single.blurb,
      points: [p.neverMore(formatINR(pricing.groupPrice), pricing.groupSize), p.extraPoint(4, formatINR(Math.min(4 * pricing.perPersonRate, pricing.groupPrice))), p.wholeYours],
    },
  ];

  const bookThese = () => {
    router.push(`${lp('/book')}?in=${checkIn}&out=${checkOut}&guests=${guests}`);
  };

  return (
    <section id="pricing" className="section" aria-labelledby="pricing-title">
      <div className="container-x">
        <div className="grid items-end gap-6 lg:grid-cols-[1fr_auto]">
          <Reveal>
            <p className="eyebrow">{p.eyebrow}</p>
            <h2 id="pricing-title" className="h-display mt-3 text-4xl sm:text-5xl">
              {p.title}
            </h2>
          </Reveal>
          <Reveal delay={0.1}><p className="max-w-sm text-muted">{p.intro}</p></Reveal>
        </div>

        <div className="mt-14 grid gap-4 lg:grid-cols-3">
          {plans.map((plan, i) => (
            <Reveal key={plan.name} delay={i * 0.08}>
              <article
                className={`relative flex h-full flex-col rounded-4xl p-7 transition duration-500 hover:-translate-y-1 sm:p-8 ${
                  plan.featured ? 'bg-wine-900 text-cream-50 shadow-soft' : 'border border-ink/10 bg-surface'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-serif text-2xl">{plan.name}</h3>
                  {plan.featured && <span className="rounded-full bg-peach-300 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-wine-950">{p.mostBooked}</span>}
                </div>
                <p className={`mt-1 text-sm ${plan.featured ? 'text-cream-100/70' : 'text-muted'}`}>{plan.blurb}</p>
                <p className="mt-8 flex flex-wrap items-baseline gap-x-2">
                  <span className="font-serif text-6xl tracking-tight">{formatINR(plan.price)}</span>
                  <span className={`text-sm ${plan.featured ? 'text-cream-100/60' : 'text-muted'}`}>{plan.unit}</span>
                </p>
                <div className={`my-7 h-px ${plan.featured ? 'bg-white/15' : 'bg-ink/10'}`} />
                <ul className="space-y-3 text-sm">
                  {plan.points.map((pt) => (
                    <li key={pt} className="flex gap-3">
                      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${plan.featured ? 'bg-blush-300 text-wine-950' : 'bg-blush-200 text-wine-900'}`}>
                        <Icon name="check" className="h-3 w-3" strokeWidth={2.4} />
                      </span>
                      {pt}
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>

        {/* Live calculator */}
        <Reveal className="mt-4">
          <div className="grid gap-8 overflow-hidden rounded-4xl bg-blush-200 p-6 text-wine-950 sm:p-10 lg:grid-cols-[1.2fr_1fr] dark:bg-wine-800 dark:text-cream-50">
            <div>
              <h3 className="font-serif text-3xl sm:text-4xl">{p.calc}</h3>
              <div className="mt-8">
                <label htmlFor="calc-guests" className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider opacity-70">{p.guests}</span>
                  <span className="font-serif text-4xl tabular-nums">{guests}</span>
                </label>
                <input
                  id="calc-guests"
                  type="range"
                  min={1}
                  max={pricing.maxGuests}
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="mt-3 w-full accent-[#4f2d0e] dark:accent-[#dfc08e]"
                  aria-valuetext={p.guestsValue(guests)}
                />
                <div className="mt-1 flex justify-between text-[11px] opacity-80">
                  <span>1</span>
                  <span>{p.groupMark(pricing.groupSize)}</span>
                  <span>{pricing.maxGuests}</span>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <label className="text-sm">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider opacity-70">{p.checkIn}</span>
                  <input type="date" min={today || undefined} value={checkIn} onChange={(e) => { const v = e.target.value; if (!v) return; setCheckIn(v); if (checkOut <= v) setCheckOut(addDays(v, 1)); }} className="w-full rounded-2xl border border-wine-900/15 bg-cream-50 px-4 py-3 text-wine-950" />
                </label>
                <label className="text-sm">
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider opacity-70">{p.checkOut}</span>
                  <input type="date" min={checkIn ? addDays(checkIn, 1) : undefined} max={checkIn ? addDays(checkIn, pricing.maxNights) : undefined} value={checkOut} onChange={(e) => e.target.value && setCheckOut(e.target.value)} className="w-full rounded-2xl border border-wine-900/15 bg-cream-50 px-4 py-3 text-wine-950" />
                </label>
              </div>
            </div>
            <div className="flex flex-col justify-between rounded-3xl bg-wine-900 p-6 text-cream-50 sm:p-8">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-cream-100/70">{p.perNight}</dt><dd className="tabular-nums">{formatINR(quote.perNight)}</dd></div>
                <div className="flex justify-between"><dt className="text-cream-100/70">{p.nights}</dt><dd className="tabular-nums">× {quote.nights}</dd></div>
                {quote.groupCapApplied && (
                  <p className="animate-fade-in rounded-xl bg-peach-300/15 px-3 py-2 text-xs text-peach-200">
                    {p.capApplied(formatINR(guests * pricing.perPersonRate - pricing.groupPrice))}
                  </p>
                )}
              </dl>
              <div className="mt-8">
                <p className="text-xs uppercase tracking-widest2 text-cream-100/60">{p.estimated}</p>
                <CountUp value={quote.total} className="mt-1 block font-serif text-6xl tabular-nums text-blush-200" />
                <p className="mt-1 text-xs text-cream-100/75">{p.mealsNote}</p>
              </div>
              <Magnetic className="mt-6 w-full">
                <button type="button" onClick={bookThese} className="btn-cream group w-full">
                  {p.cta}
                  <span className="btn-dot !bg-wine-900 !text-cream-50"><Icon name="arrow" className="h-3.5 w-3.5" /></span>
                </button>
              </Magnetic>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
