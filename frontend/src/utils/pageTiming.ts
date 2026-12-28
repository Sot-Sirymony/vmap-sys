import { useEffect, useState } from 'react';
import { authorizedFetch } from '../api/apiClient';

// V130 (FR-130-04, D-130-4): how long the first page of a visit took, sent to the VMS server only. Only the
// pages V130 is about, by a fixed name: an address, an id or a word of the plan is never sent.
const PAGES: Record<string, string> = {
  '/': 'dashboard',
  '/today': 'today',
  '/vision-map': 'vision-map',
  '/tasks': 'tasks',
  '/goals': 'goals',
  '/obstacles': 'obstacles',
  '/partners': 'partners',
};

/** The browser has settled by then, on a slow phone too. */
export const SEND_AFTER_MS = 10_000;

/** The name of the page at this address, or nothing when its speed is not reported. */
export function timedPage(pathname: string): string | undefined {
  return Object.hasOwn(PAGES, pathname) ? PAGES[pathname] : undefined;
}

/** Watches the first page of the visit and reports it once. */
export function usePageTiming(token: string | null, signedInAtStart: boolean, pathname: string) {
  // Only a visit that opened signed in: after the sign-in form the times would be the form's and the typing's.
  const [page] = useState(() => (signedInAtStart && document.visibilityState === 'visible' ? timedPage(pathname) : undefined));
  const [watch] = useState(() => ({ contentMs: 0, sent: false, observer: undefined as PerformanceObserver | undefined }));

  useEffect(() => {
    if (!page || typeof PerformanceObserver === 'undefined' || watch.observer) return;
    if (!PerformanceObserver.supportedEntryTypes?.includes('largest-contentful-paint')) return;
    watch.observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) watch.contentMs = Math.round(entry.startTime);
    });
    watch.observer.observe({ type: 'largest-contentful-paint', buffered: true });
  }, [page, watch]);

  useEffect(() => {
    if (!page || !token || watch.sent) return undefined;
    const timer = window.setTimeout(() => {
      const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
      watch.observer?.disconnect();
      if (!watch.contentMs || !navigation) return;
      watch.sent = true;
      // authorizedFetch, not apiClient: a lost report must not show a message or clear what pages have read.
      void authorizedFetch('/page-timings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page, contentMs: watch.contentMs, loadMs: Math.round(navigation.loadEventEnd) }),
      }, token).catch(() => undefined);
    }, SEND_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [page, token, watch]);
}
