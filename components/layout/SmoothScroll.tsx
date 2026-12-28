'use client';
import { useEffect } from 'react';

/** Section links (#tour, /#tour, /mr#tour) glide to the section when it is on this page. Scrolling itself is the browser's own. */
export function SmoothScroll() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest('a[href*="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const header = document.querySelector('header')?.getBoundingClientRect().height ?? 96;
      const offset = () => el.getBoundingClientRect().top - header - 8;
      window.scrollBy({ top: offset(), behavior: reduce ? 'auto' : 'smooth' });
      // Sections passed on the way get their real height only then, so correct the end position.
      let left = 3;
      const settle = () => {
        if (left-- > 0 && Math.abs(offset()) > 4) {
          window.scrollBy({ top: offset(), behavior: 'instant' });
          setTimeout(settle, 80);
        }
      };
      // Only for this jump: never pull the visitor back once they scroll themselves.
      const stop = new AbortController();
      window.addEventListener('scrollend', () => { stop.abort(); settle(); }, { signal: stop.signal });
      for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) window.addEventListener(ev, () => stop.abort(), { signal: stop.signal, passive: true });
      setTimeout(() => stop.abort(), 2500);
      history.replaceState(null, '', url.hash);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
