/**
 * Plain wrappers (no scroll animation): content is visible immediately, which makes the page
 * feel faster and avoids running an animation library for every section.
 */
export function Reveal({ children, className, as = 'div' }: { children: React.ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'section' }) {
  const Comp = as;
  return <Comp className={className}>{children}</Comp>;
}

export function SectionHeading({ eyebrow, title, intro, align = 'left', light = false }: { eyebrow: string; title: React.ReactNode; intro?: React.ReactNode; align?: 'left' | 'center'; light?: boolean }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className={`eyebrow ${light ? '!text-gold-300' : ''}`}>{eyebrow}</p>
      <h2 className={`h-display mt-3 text-4xl sm:text-5xl ${light ? 'text-cream-50' : ''}`}>{title}</h2>
      {intro ? <p className={`mt-5 text-base leading-relaxed sm:text-lg ${light ? 'text-cream-100/75' : 'text-muted'}`}>{intro}</p> : null}
    </div>
  );
}
