'use client';
import { useEffect, useRef } from 'react';
import { formatINR } from '@/lib/pricing';

/** Animated rupee amount that counts from the previous value to the new one. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  useEffect(() => {
    const el = ref.current;
    const from = prev.current;
    prev.current = value;
    if (!el || from === value) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = formatINR(value);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const p = Math.min(1, Math.max(0, (now - start) / 500));
      el.textContent = formatINR(Math.round(from + (value - from) * (1 - (1 - p) ** 4)));
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = formatINR(value);
    };
  }, [value]);
  return (
    <span className={className}>
      <span ref={ref} aria-hidden>{formatINR(value)}</span>
      <span className="sr-only" aria-live="polite">{formatINR(value)}</span>
    </span>
  );
}
