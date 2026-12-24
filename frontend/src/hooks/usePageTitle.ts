import { useEffect, useSyncExternalStore } from 'react';

/**
 * V101 (FR-101-02): the title of the record a page shows, for the browser name.
 * PageNavigation uses it only on the pages that may show one (`ownTitle` in
 * config/pageNames.ts), so no other page can put private text in the history.
 */
let recordTitle: string | null = null;
const listeners = new Set<() => void>();

function setRecordTitle(title: string | null) {
  if (title === recordTitle) return;
  recordTitle = title;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Names the browser tab after this dream, goal, step or task while the page shows it. */
export function usePageTitle(title: string | null | undefined) {
  useEffect(() => {
    // Without a title (still loading, or a record in a drawer) the page keeps the name it has.
    if (!title?.trim()) return undefined;
    setRecordTitle(title);
    return () => setRecordTitle(null);
  }, [title]);
}

/** The title the open page asked for, if any. */
export function useRecordTitle(): string | null {
  return useSyncExternalStore(subscribe, () => recordTitle);
}
