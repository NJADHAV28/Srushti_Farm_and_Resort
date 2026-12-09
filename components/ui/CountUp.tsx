'use client';
import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { formatINR } from '@/lib/pricing';

/** Animated rupee amount that counts from the previous value to the new one. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = formatINR(value);
      prev.current = value;
      return;
    }
    const controls = animate(prev.current, value, {
      duration: 0.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = formatINR(Math.round(v))),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, reduce]);
  return (
    <span ref={ref} className={className} aria-live="polite">
      {formatINR(value)}
    </span>
  );
}
