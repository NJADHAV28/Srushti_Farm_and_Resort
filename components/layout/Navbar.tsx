'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import type { Contact } from '@/lib/types';
import { SITE } from '@/lib/content';
import { Icon } from '@/components/ui/Icon';
import { useLocalePath, useT } from '@/components/i18n/I18nProvider';

/** Sections the menu links to (in page order) — used to highlight the one being read. */
const SECTIONS = ['story', 'amenities', 'gallery', 'pricing', 'location'] as const;

const digits = (p: string) => p.replace(/^\+91/, '').replace(/\D/g, '');

/** Round social icons (filled, like the reference). */
function Social({ kind }: { kind: 'facebook' | 'instagram' | 'youtube' }) {
  if (kind === 'facebook')
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] sm:h-5 sm:w-5 xl:h-[26px] xl:w-[26px]" fill="currentColor" aria-hidden>
        <path d="M12 2a10 10 0 0 0-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 12 2Z" />
      </svg>
    );
  if (kind === 'instagram')
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] sm:h-5 sm:w-5 xl:h-[26px] xl:w-[26px]" fill="currentColor" aria-hidden>
        <path d="M12 2c2.7 0 3 0 4.1.1 1 0 1.7.2 2.3.5.6.2 1.2.6 1.7 1.1s.9 1.1 1.1 1.7c.3.6.4 1.3.5 2.3.1 1.1.1 1.4.1 4.1s0 3-.1 4.1c0 1-.2 1.7-.5 2.3-.2.6-.6 1.2-1.1 1.7s-1.1.9-1.7 1.1c-.6.3-1.3.4-2.3.5-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-1 0-1.7-.2-2.3-.5a4.7 4.7 0 0 1-1.7-1.1 4.7 4.7 0 0 1-1.1-1.7c-.3-.6-.4-1.3-.5-2.3C2 15 2 14.7 2 12s0-3 .1-4.1c0-1 .2-1.7.5-2.3.2-.6.6-1.2 1.1-1.7s1.1-.9 1.7-1.1c.6-.3 1.3-.4 2.3-.5C9 2 9.3 2 12 2Zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm5.3-3.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] sm:h-5 sm:w-5 xl:h-[26px] xl:w-[26px]" fill="currentColor" aria-hidden>
      <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15.1V8.9l5.8 3.1-5.8 3.1Z" />
    </svg>
  );
}

/** "S" logo in a round cream badge + SRUSHTI / FARM & RESORT lettering. */
function Brand() {
  return (
    <span className="flex items-center gap-2 min-[400px]:gap-3 xl:gap-4">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-cream-50 ring-[3px] min-[400px]:h-14 min-[400px]:w-14 ring-wine-700 ring-offset-2 ring-offset-cream-100 xl:h-[88px] xl:w-[88px] 2xl:h-[100px] 2xl:w-[100px]">
        <Image src="/brand/s-logo.png" alt="" width={90} height={192} className="h-8 w-auto min-[400px]:h-9 xl:h-14 2xl:h-16" priority />
      </span>
      <span className="leading-none text-wine-800 dark:text-cream-100">
        <span className="block font-caps text-[22px] font-semibold min-[400px]:text-[26px] tracking-[0.02em] xl:text-[40px] 2xl:text-[46px]">SRUSHTI</span>
        <span className="mt-1.5 flex items-center gap-1.5 font-caps text-[9px] min-[400px]:gap-2 min-[400px]:text-[10px] font-semibold tracking-[0.2em] xl:text-[14px] 2xl:text-[16px]">
          <span className="h-px w-3 bg-current xl:w-5" aria-hidden />
          FARM &amp; RESORT
          <span className="h-px w-3 bg-current xl:w-5" aria-hidden />
        </span>
      </span>
    </span>
  );
}

export function Navbar({ contact }: { contact?: Contact }) {
  const t = useT();
  const lp = useLocalePath();
  const pathname = usePathname();
  const onHome = pathname === '/' || pathname === '/mr' || pathname === '/en';
  const [active, setActive] = useState<string>(onHome ? 'home' : '');
  const pillRow = useRef<HTMLUListElement>(null);

  const links = [
    { id: 'home', href: lp('/'), label: t.nav.home },
    { id: 'story', href: `${lp('/')}#story`, label: t.nav.about },
    { id: 'amenities', href: `${lp('/')}#amenities`, label: t.nav.facilities },
    { id: 'gallery', href: `${lp('/')}#gallery`, label: t.nav.gallery },
    { id: 'pricing', href: `${lp('/')}#pricing`, label: t.nav.packages },
    { id: 'location', href: `${lp('/')}#location`, label: t.nav.contact },
  ];

  const saved = [contact?.phone, contact?.whatsapp].filter(Boolean).map((p) => digits(p!));
  const phones = (saved.length ? saved : SITE.phones).filter((p, i, a) => a.indexOf(p) === i);
  const social = [
    { kind: 'facebook' as const, href: SITE.facebook },
    { kind: 'instagram' as const, href: contact?.instagram || '' },
    { kind: 'youtube' as const, href: SITE.youtube },
  ];

  // Highlight the menu item of the section in the middle of the screen ("Home" while on the hero).
  useEffect(() => {
    if (!onHome) {
      setActive('');
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const mid = window.innerHeight * 0.45;
      let current = 'home';
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= mid) current = id;
      }
      setActive(current);
    };
    // At most once per drawn frame, so scrolling stays smooth on slow phones.
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [onHome]);

  // Phones / tablets: keep the highlighted pill visible in the sideways-scrolling row.
  useEffect(() => {
    const row = pillRow.current;
    const pill = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!row || !pill || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2, behavior: 'smooth' });
  }, [active]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded focus:bg-wine-800 focus:px-4 focus:py-2 focus:text-white">
        {t.nav.skip}
      </a>

      {/* Top bar: address | phones ………… facebook · instagram · youtube */}
      <div className="bg-wine-800 text-cream-100">
        <div className="mx-auto flex min-h-[44px] w-full max-w-[1600px] items-center justify-between gap-1.5 px-2.5 py-1.5 text-[10px] leading-tight min-[400px]:text-[11px] sm:gap-4 sm:px-8 sm:text-[13px] xl:h-[52px] xl:px-14 xl:text-[17px]">
          <div className="flex min-w-0 items-center gap-2 sm:gap-6 xl:gap-12">
            <a href={`${lp('/')}#location`} className="flex shrink-0 items-center gap-1 hover:text-white sm:min-w-0 sm:shrink sm:gap-3">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 sm:h-5 sm:w-5 xl:h-6 xl:w-6" fill="currentColor" aria-hidden>
                <path d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
              </svg>
              <span className="whitespace-nowrap sm:hidden">{t.nav.addressLines[0]}<br />{t.nav.addressLines[1]}</span>
              <span className="hidden truncate sm:inline">{t.nav.address}</span>
            </a>
            <span className="h-6 w-px shrink-0 bg-cream-100/60 sm:h-7" aria-hidden />
            <span className="flex items-center gap-1.5 sm:gap-3">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" fill="currentColor" aria-hidden>
                <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" />
              </svg>
              <span className="whitespace-nowrap font-semibold sm:tracking-wide">
                {phones.map((p, i) => (
                  <span key={p} className={i > 0 ? "max-[379px]:hidden" : undefined}>
                    {i > 0 && <span className="mx-0.5 sm:mx-1.5">/</span>}
                    <a href={`tel:+91${p}`} className="hover:text-white">{p}</a>
                  </span>
                ))}
              </span>
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3 xl:gap-4">
            {social.map((s) =>
              s.href ? (
                <a key={s.kind} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.kind} className="hover:text-white">
                  <Social kind={s.kind} />
                </a>
              ) : (
                <span key={s.kind} className="opacity-95">
                  <Social kind={s.kind} />
                </span>
              ),
            )}
          </div>
        </div>
      </div>

      {/* Main header (stays on screen while scrolling) */}
      <header className="sticky top-0 z-50 bg-cream-100 dark:bg-wine-950">
        <nav aria-label="Main" className="mx-auto flex h-[72px] w-full max-w-[1600px] items-center justify-between gap-3 px-3 sm:h-[84px] sm:px-8 xl:h-[110px] xl:px-14">
          <Link href={lp('/')} aria-label="Srushti Farm & Resort" className="shrink-0">
            <Brand />
          </Link>

          <ul className="hidden items-center gap-1 xl:flex 2xl:gap-3">
            {links.map((n) => {
              const on = active === n.id;
              return (
                <li key={n.id}>
                  <a
                    href={n.href}
                    aria-current={on ? 'true' : undefined}
                    className={`block whitespace-nowrap rounded-full px-4 py-2.5 text-[16px] font-medium transition-colors 2xl:px-6 2xl:py-3 2xl:text-[18px] ${
                      on ? 'bg-wine-700 text-cream-50' : 'text-wine-900 hover:bg-wine-700/10 dark:text-cream-100 dark:hover:bg-white/10'
                    }`}
                  >
                    {n.label}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <Link
              href={lp('/book')}
              className="group inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-wine-700 px-3 py-2 text-[12px] font-semibold text-cream-50 min-[400px]:px-3.5 min-[400px]:py-2.5 min-[400px]:text-[13px] shadow-[0_8px_18px_-6px_rgba(58,31,10,.6)] ring-2 ring-blush-400/50 transition hover:bg-wine-800 sm:gap-3 sm:px-6 sm:py-3 sm:text-[16px] 2xl:px-8 2xl:py-4 2xl:text-[18px]"
            >
              <Icon name="calendar" className="h-5 w-5 sm:h-6 sm:w-6" />
              {t.nav.bookNow}
              <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-0.5 sm:h-5 sm:w-5" />
            </Link>
          </div>
        </nav>

        <ul ref={pillRow} className="no-scrollbar mx-auto flex max-w-[1600px] items-center justify-between gap-0 overflow-x-auto px-2 pb-2.5 sm:justify-center sm:gap-2 sm:px-8 xl:hidden">
          {links.map((n) => {
            const on = active === n.id;
            return (
              <li key={n.id} className="shrink-0">
                <a
                  href={n.href}
                  aria-current={on ? 'true' : undefined}
                  className={`block whitespace-nowrap rounded-full px-[7px] py-1.5 text-[11px] font-medium transition-colors min-[400px]:px-2 min-[400px]:text-[12px] sm:px-5 sm:py-2 sm:text-[16px] ${
                    on ? 'bg-wine-700 text-cream-50' : 'text-wine-900 dark:text-cream-100'
                  }`}
                >
                  {n.label}
                </a>
              </li>
            );
          })}
        </ul>
      </header>
    </>
  );
}
