import { useEffect, useRef, useState } from 'react';

const SHOWN_MS = 10_000;

/** V76 (FR-76-17, FR-76-20): one change that can be undone for 10 seconds. */
export function useUndo() {
  const [offer, setOffer] = useState<{ message: string; undo: () => void; untilUsed: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** untilUsed: the offer ends early once what it is about is in use. */
  function offerUndo(message: string, undo: () => void, untilUsed = false) {
    clearTimeout(timer.current);
    setOffer({ message, undo, untilUsed });
    timer.current = setTimeout(() => setOffer(null), SHOWN_MS);
  }

  function clear() {
    clearTimeout(timer.current);
    setOffer(null);
  }

  return { offer, offerUndo, clear };
}
