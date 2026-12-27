import { useEffect, useRef, useState } from 'react';

/**
 * V107 (FR-107-03): a page with a list and one form above it. Opening the form brings it into view with the focus on
 * its heading; afterwards the person is back at the entry, or at the top of the list when it is gone.
 */
export function useEntryFocus(editing: number | string | null, domId: (id: number) => string) {
  const formHeading = useRef<HTMLHeadingElement>(null);
  const listTop = useRef<HTMLDivElement>(null);
  const [goTo, setGoTo] = useState<number | 'list' | null>(null);

  useEffect(() => {
    if (editing === null) return;
    formHeading.current?.focus({ preventScroll: true });
    formHeading.current?.scrollIntoView?.({ block: 'start' });
  }, [editing]);

  useEffect(() => {
    if (goTo === null) return;
    const target = (goTo === 'list' ? null : document.getElementById(domId(goTo))) ?? listTop.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: 'nearest' });
    setGoTo(null);
  }, [goTo, domId]);

  return { formHeading, listTop, goBackTo: (id: number | null) => setGoTo(id ?? 'list') };
}
