import { useEffect } from 'react';

/** How long nothing may have arrived before the connection counts as quiet. */
const QUIET_MS = 2000;

/** The device's own wish to save data (Android, Chrome); browsers without it never say so. */
function savesData() {
  return (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
}

/**
 * V100 (FR-100-16): once `active` and the connection has been quiet for a
 * moment, fetches these pages one after the other, so that opening them does
 * not wait. Nothing is fetched when the device asks to save data.
 */
export function useLoadAhead(active: boolean, pages: readonly { preload: () => Promise<void> }[]) {
  useEffect(() => {
    if (!active || savesData()) return undefined;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const observer = typeof PerformanceObserver === 'undefined' ? null : new PerformanceObserver(() => wait());
    const fetchAll = async () => {
      observer?.disconnect();
      for (const page of pages) {
        if (stopped) return;
        await page.preload();
      }
    };
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void fetchAll(), QUIET_MS);
    };
    observer?.observe({ type: 'resource' });
    wait();
    return () => {
      stopped = true;
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [active, pages]);
}
