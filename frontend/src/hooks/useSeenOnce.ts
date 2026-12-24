import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * V89 (NFR-89-03): true once the element has come near the screen, so a folded
 * card asks for its own data only when a person gets to it. Without
 * `waiting`, or in a browser that cannot tell, it is true from the start.
 */
export function useSeenOnce(waiting: boolean) {
  const canTell = typeof IntersectionObserver === 'function';
  const [seen, setSeen] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);

  const ref = useCallback((element: HTMLElement | null) => {
    observer.current?.disconnect();
    if (!element || typeof IntersectionObserver !== 'function') return;
    observer.current = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setSeen(true);
        observer.current?.disconnect();
      }
    }, { rootMargin: '100px' });
    observer.current.observe(element);
  }, []);

  useEffect(() => () => observer.current?.disconnect(), []);

  return { ref, seen: seen || !waiting || !canTell };
}
