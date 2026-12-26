import { useEffect, useRef } from 'react';

const CHANGED = 'vms:records-changed';

/** V121: something was saved in a window over the page; lists and drawers read their records again. */
export function announceRecordsChanged() {
  window.dispatchEvent(new Event(CHANGED));
}

export function useRecordsChanged(onChanged: (() => void) | undefined) {
  const latest = useRef(onChanged);
  latest.current = onChanged;
  useEffect(() => {
    const listen = () => latest.current?.();
    window.addEventListener(CHANGED, listen);
    return () => window.removeEventListener(CHANGED, listen);
  }, []);
}
