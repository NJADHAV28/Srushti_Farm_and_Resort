'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '@/components/ui/Icon';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { useLocalePath, useT } from '@/components/i18n/I18nProvider';
import { ThemeToggle } from './ThemeToggle';

/** Top bar: transparent over the hero photo, solid once the page scrolls (and on every other page). */
export function Navbar() {
  const t = useT();
  const lp = useLocalePath();
  const pathname = usePathname();
  // Transparent only over the homepage hero video; solid everywhere else (e.g. /book).
  const overHero = pathname === '/' || pathname === '/mr';
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const links = [
    { href: `${lp('/')}#tour`, label: t.nav.tour },
    { href: `${lp('/')}#amenities`, label: t.nav.amenities },
    { href: `${lp('/')}#pricing`, label: t.nav.pricing },
    { href: `${lp('/')}#menu`, label: t.nav.menu },
    { href: `${lp('/')}#location`, label: t.nav.location },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  const solid = scrolled || open || !overHero;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid ? 'border-b border-ink/10 bg-bg/95 text-ink backdrop-blur' : 'bg-gradient-to-b from-black/45 to-transparent text-cream-50'
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-coral-500 focus:px-4 focus:py-2 focus:text-white">
        {t.nav.skip}
      </a>
      <nav
        aria-label="Main"
        className="container-x flex h-16 items-center justify-between gap-3 sm:h-[72px]"
      >
        <Link href={lp('/')} className="group flex items-center gap-2.5" aria-label="Srushti Farm & Resort">
          <Image src="/brand/s-logo.png" alt="" width={90} height={192} className="h-10 w-auto sm:h-11" priority />
          <span className="leading-tight">
            <span className="block font-serif text-lg">Srushti</span>
            <span className={`block text-[11px] ${solid ? 'text-muted' : 'text-cream-100/80'}`}>Farm &amp; Resort</span>
          </span>
        </Link>

        <ul className="hidden items-center gap-0.5 lg:flex">
          {links.map((n) => (
            <li key={n.href}>
              <a href={n.href} className="px-3.5 py-2 text-sm font-medium underline-offset-[6px] hover:underline">
                {n.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5">
          <LanguageToggle tone={solid ? 'auto' : 'light'} />
          <ThemeToggle />
          <Link href={lp('/book')} className="btn-clay ml-1 hidden !px-5 !py-2.5 sm:inline-flex">
            {t.nav.bookNow}
          </Link>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded lg:hidden"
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
            className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-wine-900 p-6 text-cream-50 sm:top-[72px] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <ul className="flex flex-col">
              {[...links, { href: lp('/book'), label: t.nav.booking }].map((n) => (
                <li key={n.href}>
                  <a href={n.href} onClick={() => setOpen(false)} className="block border-b border-white/10 py-4 text-2xl font-medium">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center justify-between gap-3">
              <LanguageToggle tone="light" />
              <Link href={lp('/book')} onClick={() => setOpen(false)} className="btn-clay">{t.nav.bookNow}</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
