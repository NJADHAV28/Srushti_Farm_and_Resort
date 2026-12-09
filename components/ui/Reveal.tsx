'use client';
import { motion, useReducedMotion, type Variants } from 'framer-motion';

const variants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: (delay: number) => ({ opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1], delay } }),
};

/** Fades + lifts children into view once. Respects prefers-reduced-motion. */
export function Reveal({ children, delay = 0, className, as = 'div' }: { children: React.ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'section' }) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  if (reduce) return <Comp className={className}>{children}</Comp>;
  return (
    <Comp className={className} variants={variants} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-10% 0px' }} custom={delay}>
      {children}
    </Comp>
  );
}

export function SectionHeading({ eyebrow, title, intro, align = 'left', light = false }: { eyebrow: string; title: React.ReactNode; intro?: React.ReactNode; align?: 'left' | 'center'; light?: boolean }) {
  return (
    <Reveal className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className={`eyebrow ${light ? '!text-gold-300' : ''}`}>{eyebrow}</p>
      <h2 className={`h-display mt-3 text-4xl sm:text-5xl lg:text-6xl ${light ? 'text-cream-50' : ''}`}>{title}</h2>
      {intro ? <p className={`mt-5 text-base leading-relaxed sm:text-lg ${light ? 'text-cream-100/75' : 'text-muted'}`}>{intro}</p> : null}
    </Reveal>
  );
}
