'use client';
import { motion, useScroll } from 'framer-motion';
import { WhatsAppGlyph } from '@/components/ui/Icon';
import { useLang } from '@/components/i18n/I18nProvider';

/** Thin progress bar at the very top of the page (a single GPU-transformed element). */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-coral-500 to-coral-400"
      style={{ scaleX: scrollYProgress }}
    />
  );
}

/** Floating WhatsApp click-to-chat button. */
export function WhatsAppFab({ number }: { number: string }) {
  const lang = useLang();
  if (!number) return null;
  const text = lang === 'mr' ? 'नमस्कार! मला सृष्टी फार्म अँड रिसॉर्टमधील मुक्कामाबद्दल माहिती हवी आहे.' : 'Hi! I would like to know more about staying at Srushti Farm & Resort.';
  const href = `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={lang === 'mr' ? 'व्हॉट्सॲपवर संवाद साधा' : 'Chat with us on WhatsApp'}
      className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-5px_rgba(37,211,102,.6)] transition-transform hover:scale-105"
    >
      <WhatsAppGlyph className="h-7 w-7" />
    </a>
  );
}
