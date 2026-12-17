'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import type { Contact } from '@/lib/types';
import { SITE } from '@/lib/content';
import { Icon } from '@/components/ui/Icon';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { useLocalePath, useT } from '@/components/i18n/I18nProvider';
import { ThemeToggle } from './ThemeToggle';

/** Sections the menu links to (in page order) — used to highlight the one being read. */
const SECTIONS = ['story', 'amenities', 'gallery', 'pricing', 'location'] as const;

const digits = (p: string) => p.replace(/^\+91/, '').replace(/\D/g, '');

/** Round social icons (filled, like the reference). */
function Social({ kind }: { kind: 'facebook' | 'instagram' | 'youtube' }) {
  if (kind === 'facebook')
    return (
      <svg viewBox="0 0 24 24" className="h-[26px] w-[26px]" fill="currentColor" aria-hidden>
        <path d="M12 2a10 10 0 0 0-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 12 2Z" />
      </svg>
    );
  if (kind === 'instagram')
    return (
      <svg viewBox="0 0 24 24" className="h-[26px] w-[26px]" fill="currentColor" aria-hidden>
        <path d="M12 2c2.7 0 3 0 4.1.1 1 0 1.7.2 2.3.5.6.2 1.2.6 1.7 1.1s.9 1.1 1.1 1.7c.3.6.4 1.3.5 2.3.1 1.1.1 1.4.1 4.1s0 3-.1 4.1c0 1-.2 1.7-.5 2.3-.2.6-.6 1.2-1.1 1.7s-1.1.9-1.7 1.1c-.6.3-1.3.4-2.3.5-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-1 0-1.7-.2-2.3-.5a4.7 4.7 0 0 1-1.7-1.1 4.7 4.7 0 0 1-1.1-1.7c-.3-.6-.4-1.3-.5-2.3C2 15 2 14.7 2 12s0-3 .1-4.1c0-1 .2-1.7.5-2.3.2-.6.6-1.2 1.1-1.7s1.1-.9 1.7-1.1c.6-.3 1.3-.4 2.3-.5C9 2 9.3 2 12 2Zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm5.3-3.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className="h-[26px] w-[26px]" fill="currentColor" aria-hidden>
      <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15.1V8.9l5.8 3.1-5.8 3.1Z" />
    </svg>
  );
}

/** "S" logo in a round cream badge + SRUSHTI / FARM & RESORT lettering. */
function Brand() {
  return (
    <span className="flex items-center gap-3 xl:gap-4">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-cream-50 ring-[3px] ring-wine-700 ring-offset-2 ring-offset-cream-100 xl:h-[88px] xl:w-[88px] 2xl:h-[100px] 2xl:w-[100px]">
        <Image src="/brand/s-logo.png" alt="" width={90} height={192} className="h-9 w-auto xl:h-14 2xl:h-16" priority />
      </span>
      <span className="leading-none text-wine-800 dark:text-cream-100">
        <span className="block font-caps text-[26px] font-semibold tracking-[0.02em] xl:text-[40px] 2xl:text-[46px]">SRUSHTI</span>
        <span className="mt-1.5 flex items-center gap-2 font-caps text-[10px] font-semibold tracking-[0.2em] xl:text-[14px] 2xl:text-[16px]">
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
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>(onHome ? 'home' : '');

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
    const onScroll = () => {
      const mid = window.innerHeight * 0.45;
      let current = 'home';
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= mid) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [onHome]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded focus:bg-wine-800 focus:px-4 focus:py-2 focus:text-white">
        {t.nav.skip}
      </a>

      {/* Top bar: address | phones ………… facebook · instagram · youtube */}
      <div className="bg-wine-800 text-cream-100">
        <div className="mx-auto flex h-11 w-full max-w-[1600px] items-center justify-between gap-4 px-4 text-[13px] sm:px-8 xl:h-[52px] xl:px-14 xl:text-[17px]">
          <div className="flex min-w-0 items-center gap-6 xl:gap-12">
            <a href={`${lp('/')}#location`} className="hidden min-w-0 items-center gap-3 hover:text-white md:flex">
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 xl:h-6 xl:w-6" fill="currentColor" aria-hidden>
                <path d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
              </svg>
              <span className="truncate">{t.nav.address}</span>
            </a>
            <span className="hidden h-7 w-px bg-cream-100/60 md:block" aria-hidden />
            <span className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden>
                <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" />
              </svg>
              <span className="font-semibold tracking-wide">
                {phones.map((p, i) => (
                  <span key={p}>
                    {i > 0 && <span className="mx-1.5">/</span>}
                    <a href={`tel:+91${p}`} className="hover:text-white">{p}</a>
                  </span>
                ))}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-3 xl:gap-4">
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
        <nav aria-label="Main" className="mx-auto flex h-[76px] w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-8 xl:h-[110px] xl:px-14">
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
              className="group hidden items-center gap-3 rounded-full bg-wine-700 px-6 py-3 text-[16px] font-semibold text-cream-50 shadow-[0_8px_18px_-6px_rgba(58,31,10,.6)] ring-2 ring-blush-400/50 transition hover:bg-wine-800 sm:inline-flex 2xl:px-8 2xl:py-4 2xl:text-[18px]"
            >
              <Icon name="calendar" className="h-6 w-6" />
              {t.nav.bookNow}
              <Icon name="arrow" className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              className="grid h-11 w-11 place-items-center rounded-full text-wine-800 hover:bg-wine-700/10 dark:text-cream-100 xl:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
              onClick={() => setOpen((o) => !o)}
            >
              <Icon name={open ? 'close' : 'menu'} className="h-6 w-6" />
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              className="fixed inset-x-0 bottom-0 top-[76px] z-40 overflow-y-auto bg-wine-800 p-6 text-cream-50 xl:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ul className="flex flex-col">
                {[...links.slice(0, 5), { id: 'menu', href: `${lp('/')}#menu`, label: t.nav.menu }, links[5]].map((n) => (
                  <li key={n.id}>
                    <a href={n.href} onClick={() => setOpen(false)} className={`block border-b border-white/10 py-4 text-2xl font-medium ${active === n.id ? 'text-blush-300' : ''}`}>
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
              <Link href={lp('/book')} onClick={() => setOpen(false)} className="btn-cream mt-8 w-full !py-4 text-base">
                <Icon name="calendar" className="h-5 w-5" /> {t.nav.bookNow}
              </Link>
              <div className="mt-8 flex items-center justify-between">
                <LanguageToggle tone="light" />
                <ThemeToggle />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
