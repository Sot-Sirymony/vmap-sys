import { useEffect } from 'react';
import { useLocation } from 'react-router';

/** How long the cards above the section may still be loading and pushing it down. */
const SETTLE_MS = 3000;

/**
 * V89 (FR-89-12): opens a page at the section its address names (#id). The
 * cards above it may still be loading, so it stays in place while the page
 * grows, until the person scrolls, taps or types.
 */
export function useScrollToSection(id: string) {
  const { hash } = useLocation();

  useEffect(() => {
    const section = hash === `#${id}` ? document.getElementById(id) : null;
    if (!section) return undefined;
    const show = () => section.scrollIntoView?.({ block: 'start' });
    show();
    if (typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(show);
    observer.observe(section.parentElement ?? section);
    const stop = () => observer.disconnect();
    const signs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    signs.forEach((sign) => window.addEventListener(sign, stop, { passive: true }));
    const timer = window.setTimeout(stop, SETTLE_MS);
    return () => {
      stop();
      window.clearTimeout(timer);
      signs.forEach((sign) => window.removeEventListener(sign, stop));
    };
  }, [hash, id]);
}
