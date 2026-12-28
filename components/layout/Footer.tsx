import Image from 'next/image';
import { SITE } from '@/lib/content';
import { getDictionary, localePath, type Locale } from '@/lib/i18n';
import type { Contact } from '@/lib/types';
import { Icon, WhatsAppGlyph } from '@/components/ui/Icon';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { ThemeToggle } from './ThemeToggle';
import { CookieSettingsButton } from '@/components/legal/CookieBanner';

export function Footer({ contact, lang }: { contact: Contact; lang: Locale }) {
  const t = getDictionary(lang);
  const items = [
    contact.phone && { icon: <Icon name="phone" className="h-4 w-4" />, label: contact.phone.replace(/^\+91/, '+91 '), href: `tel:${contact.phone}` },
    contact.whatsapp && { icon: <WhatsAppGlyph className="h-4 w-4" />, label: t.location.whatsapp, href: `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}` },
    contact.email && { icon: <Icon name="mail" className="h-4 w-4" />, label: contact.email, href: `mailto:${contact.email}` },
    contact.instagram && { icon: <Icon name="instagram" className="h-4 w-4" />, label: 'Instagram', href: contact.instagram },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; href: string }[];

  const explore = [
    { href: `${localePath(lang, '/')}#tour`, label: t.nav.tour },
    { href: `${localePath(lang, '/')}#amenities`, label: t.nav.amenities },
    { href: `${localePath(lang, '/')}#pricing`, label: t.nav.pricing },
    { href: `${localePath(lang, '/')}#menu`, label: t.nav.menu },
    { href: localePath(lang, '/book'), label: t.nav.booking },
    { href: localePath(lang, '/review'), label: t.reviews.write },
  ];

  return (
    <footer className="bg-wine-950 text-cream-100">
      <div>
        <div className="container-x grid gap-12 pb-10 pt-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex gap-5">
            <Image src="/brand/s-logo.png" alt="" width={90} height={192} className="h-20 w-auto shrink-0" />
            <div>
            <p className="font-serif text-3xl">Srushti</p>
            <p className="mt-1 text-sm text-blush-300">{SITE.marathiName}</p>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream-100/70">{t.footer.tagline}</p>
            <div className="mt-6 flex items-center gap-2"><LanguageToggle tone="light" className="w-fit" /><ThemeToggle className="text-cream-100" /></div>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-blush-300">{t.footer.explore}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {explore.map((e) => (
                <li key={e.href}><a href={e.href} className="text-cream-100/80 transition hover:text-white">{e.label}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-blush-300">{t.footer.visit}</p>
            <address className="mt-4 flex gap-2 text-sm not-italic leading-relaxed text-cream-100/80">
              <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-blush-300" />
              <span>{contact.address || `${SITE.address.plusCode}, ${SITE.address.street}, ${SITE.address.locality}, ${SITE.address.region} ${SITE.address.postalCode}`}</span>
            </address>
            <a href={SITE.directions} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm text-blush-200 hover:text-white">
              {t.location.directions} <Icon name="arrow" className="h-4 w-4" />
            </a>
          </div>
          <div>
            <p className="text-sm font-semibold text-blush-300">{t.footer.contact}</p>
            <ul className="mt-4 space-y-3 text-sm">
              {items.length ? (
                items.map((it) => (
                  <li key={it.href}>
                    <a href={it.href} className="inline-flex items-center gap-2.5 text-cream-100/80 transition hover:text-white" {...(it.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                      <span className="text-blush-300">{it.icon}</span> {it.label}
                    </a>
                  </li>
                ))
              ) : (
                <li className="text-cream-100/60">{t.footer.noContact}</li>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-cream-100/80 sm:flex-row">
            <p>© {new Date().getFullYear()} {SITE.name}. {t.footer.rights}</p>
            <nav aria-label={t.legal.privacy} className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
              <a href={localePath(lang, '/privacy')} className="hover:text-white hover:underline">{t.legal.privacy}</a>
              <a href={localePath(lang, '/terms')} className="hover:text-white hover:underline">{t.legal.terms}</a>
              <a href={localePath(lang, '/cookies')} className="hover:text-white hover:underline">{t.legal.cookies}</a>
              <CookieSettingsButton label={t.legal.cookieSettings} />
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
