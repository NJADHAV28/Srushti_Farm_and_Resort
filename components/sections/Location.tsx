'use client';
import { useEffect, useRef, useState } from 'react';
import { SITE } from '@/lib/content';
import type { Contact } from '@/lib/types';
import { Icon, WhatsAppGlyph } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Reveal';
import { Magnetic } from '@/components/ui/Magnetic';
import { useLang, useT } from '@/components/i18n/I18nProvider';
import { saveConsent, useConsent } from '@/components/legal/consent';

/** The Google Map iframe is injected only when the section approaches the viewport. */
export function Location({ contact }: { contact: Contact }) {
  const consent = useConsent();
  const allowMap = Boolean(consent?.maps);
  const t = useT();
  const lang = useLang();
  const [load, setLoad] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setLoad(true);
        io.disconnect();
      }
    }, { rootMargin: '300px 0px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);

  const address = contact.address || `${SITE.address.plusCode}, ${SITE.address.street}, ${SITE.address.locality}, ${SITE.address.region} ${SITE.address.postalCode}`;
  const embed = `${SITE.mapEmbed}${lang === 'mr' ? '&hl=mr' : ''}`;

  return (
    <section id="location" className="section pt-8" aria-labelledby="location-title">
      <div className="container-x">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <Reveal>
            <p className="eyebrow">{t.location.eyebrow}</p>
            <h2 id="location-title" className="h-display mt-3 text-4xl sm:text-5xl">{t.location.title}</h2>
            <p className="mt-5 flex items-start gap-2 text-muted"><Icon name="pin" className="mt-1 h-4 w-4 shrink-0" /> {address}</p>
          </Reveal>
          <div className="flex flex-wrap gap-2">
            <Magnetic>
              <a href={SITE.directions} target="_blank" rel="noopener noreferrer" className="btn-primary group">
                {t.location.directions}
                <span className="btn-dot"><Icon name="arrow" className="h-3.5 w-3.5 -rotate-45" /></span>
              </a>
            </Magnetic>
            {contact.whatsapp && (
              <a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="btn-outline">
                <WhatsAppGlyph className="h-4 w-4" /> {t.location.whatsapp}
              </a>
            )}
            {contact.phone && (
              <a href={`tel:${contact.phone}`} className="btn-outline">
                <Icon name="phone" className="h-4 w-4" /> {t.location.call}
              </a>
            )}
          </div>
        </div>

        <div ref={box} className="relative mt-12 aspect-[4/5] overflow-hidden rounded-4xl bg-wine-900 sm:aspect-[16/7]">
          {load && allowMap ? (
            <iframe
              src={embed}
              title={t.location.mapTitle}
              className="absolute inset-0 h-full w-full border-0 grayscale-[35%] sepia-[15%]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          ) : consent !== undefined && !allowMap ? (
            <div className="absolute inset-0 grid place-items-center p-6 text-center text-cream-50">
              <span className="flex max-w-sm flex-col items-center gap-4">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-cream-50 text-wine-950"><Icon name="pin" className="h-7 w-7" /></span>
                <span className="text-sm leading-relaxed text-cream-100">{t.legal.map.blocked}</span>
                <button type="button" onClick={() => saveConsent(true)} className="rounded-full bg-cream-50 px-5 py-2.5 text-sm font-semibold text-wine-900 hover:bg-white">
                  {t.legal.map.load}
                </button>
              </span>
            </div>
          ) : (
            <div className="absolute inset-0 grid place-items-center text-cream-50">
              <span className="flex flex-col items-center gap-3">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-cream-50 text-wine-950"><Icon name="pin" className="h-7 w-7" /></span>
                <span className="text-xs uppercase tracking-widest2 text-blush-200">{t.location.loading}</span>
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-cream-50/95 px-4 py-2 text-xs font-semibold text-wine-950 shadow-soft">
            {SITE.address.plusCode} · {SITE.address.locality}
          </div>
        </div>
      </div>
    </section>
  );
}
