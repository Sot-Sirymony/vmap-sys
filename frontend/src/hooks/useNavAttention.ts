import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { getNavAttention, type NavAttention } from '../api/navApi';
import type { NavSignal } from '../components/layout/nav-items';
import { tr } from '../i18n/translate';

/**
 * V77 (FR-77-13 to FR-77-15): the counts beside Today, Obstacles, Requests and
 * the reviews. Fetched after sign-in, on each page change (so the app's own
 * saves show soon after), when the window regains focus and every 5 minutes
 * while visible. A failed fetch shows no signals and no error (BR-77-03).
 */
const REFRESH_MS = 5 * 60 * 1000;
let attention: NavAttention | null = null;
/**
 * V117 (NFR-117-04): the counts of the last change of page. They decide which links stand under a folded
 * group, so no link moves under the pointer when the numbers are read again on the same page.
 */
let atPageChange: NavAttention | null = null;
const listeners = new Set<() => void>();

function publish(next: NavAttention | null, pageChanged: boolean) {
  attention = next;
  if (pageChanged || !atPageChange) atPageChange = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** For tests: forget the counts. */
export function resetNavAttention() {
  attention = null;
  atPageChange = null;
}

/** The counts, for any component that shows signals. */
export function useNavAttention() {
  return useSyncExternalStore(subscribe, () => attention, () => attention);
}

/** The counts of the last change of page (NFR-117-04). */
export function useNavAttentionAtPageChange() {
  return useSyncExternalStore(subscribe, () => atPageChange, () => atPageChange);
}

/** Mounted once, in the app layout: fetches and refreshes the counts. */
export function useNavAttentionLoader(token: string | null | undefined) {
  const location = useLocation();

  useEffect(() => {
    if (!token) {
      publish(null, true);
      return undefined;
    }
    let cancelled = false;
    const load = (pageChanged: boolean) => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      Promise.resolve()
        .then(() => getNavAttention(token))
        .then((next) => { if (!cancelled) publish(next ?? null, pageChanged); })
        .catch(() => { if (!cancelled) publish(null, pageChanged); });
    };
    load(true);
    const readAgain = () => load(false);
    const timer = window.setInterval(readAgain, REFRESH_MS);
    window.addEventListener('focus', readAgain);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', readAgain);
    };
  }, [token, location.pathname]);
}

/**
 * What a link shows: a number (hidden at 0, "9+" above 9), "Due", or nothing,
 * plus the words a screen reader hears (FR-77-14).
 */
export function signalFor(signal: NavSignal | undefined, counts: NavAttention | null, off: string[]):
  { text: string; spoken: string } | null {
  if (!signal || !counts) return null;
  // V104 (BO-104-2): a wellbeing alert is announced whatever the person switched off.
  if (signal !== 'coaching' && (off.includes(signal) || off.includes('all'))) return null;
  const number = (value: number, spoken: string) => (value > 0 ? { text: value > 9 ? '9+' : String(value), spoken } : null);
  switch (signal) {
    case 'today': return number(counts.today, tr('{count} due', { count: counts.today }));
    case 'obstacles': return number(counts.blockingObstacles, tr('{count} blocking', { count: counts.blockingObstacles }));
    case 'requests': return number(counts.followUpsDue, tr('{count} follow-ups due', { count: counts.followUpsDue }));
    case 'weeklyReview': return counts.weeklyReviewDue ? { text: tr('Due'), spoken: tr('due') } : null;
    case 'monthlyReview': return counts.monthlyReviewDue ? { text: tr('Due'), spoken: tr('due') } : null;
    case 'coaching': return number(counts.openAlerts ?? 0, tr('{count} open wellbeing alerts', { count: counts.openAlerts ?? 0 }));
    default: return null;
  }
}
