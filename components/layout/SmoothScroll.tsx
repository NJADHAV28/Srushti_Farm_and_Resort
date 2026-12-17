'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';

/**
 * Light Lenis smooth scrolling for mouse / trackpad only.
 *  • Touch devices keep native scrolling (fastest and most natural on phones).
 *  • Low smoothing (lerp 0.14) so the page follows the wheel closely instead of "floating".
 *  • Lenis runs its own animation frame loop (no GSAP needed).
 *  • Disabled for prefers-reduced-motion.
 */
export function SmoothScroll() {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = matchMedia('(pointer: coarse)').matches;

    let lenis: Lenis | null = null;
    if (!reduce && !touch) {
      lenis = new Lenis({ lerp: 0.14, wheelMultiplier: 1, smoothWheel: true, syncTouch: false, autoRaf: true });
      (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    }

    // Section links (#tour, /#tour, /mr#tour) glide to the section when it is on this page.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest('a[href*="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { offset: -(document.querySelector("header")?.getBoundingClientRect().height ?? 96) - 8, duration: 1.1 });
      else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', url.hash);
    };
    document.addEventListener('click', onClick);

    return () => {
      document.removeEventListener('click', onClick);
      lenis?.destroy();
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, []);
  return null;
}
