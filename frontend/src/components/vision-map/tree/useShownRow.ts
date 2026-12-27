import { useEffect, useRef, useState } from 'react';

/** FR-115-17: how long the row that was asked for stays marked. */
export const MARKED_FOR_MS = 3000;

/** Why the map would leave the item out: its filters, or because the item is hidden (V102.1). */
export type LeftOut = 'filter' | 'hidden';

/**
 * FR-115-17 and FR-115-18: one row brought into view. The way to it is open for this visit only, and the filters that
 * would leave it out are put aside until the person changes one. `filters` is their present choice, as one text.
 */
export function useShownRow(filters: string) {
  const [way, setWay] = useState<string[]>([]);
  const [aside, setAside] = useState<LeftOut | null>(null);
  const [marked, setMarked] = useState<string | null>(null);
  const reach = useRef<(() => void) | null>(null);
  const [asked, setAsked] = useState(0);

  useEffect(() => setAside(null), [filters]);

  // Once the row is drawn.
  useEffect(() => {
    if (!asked) return undefined;
    const soon = setTimeout(() => reach.current?.(), 0);
    const later = setTimeout(() => setMarked(null), MARKED_FOR_MS);
    return () => {
      clearTimeout(soon);
      clearTimeout(later);
    };
  }, [asked]);

  return {
    way, aside, marked,
    show(key: string, wayTo: string[], leftOut: LeftOut | null, onDrawn: () => void) {
      reach.current = onDrawn;
      setWay(wayTo);
      setAside(leftOut);
      setMarked(key);
      setAsked((count) => count + 1);
    },
    endAside: () => setAside(null),
    /** The person folded one row, or the whole map, again. */
    forgetWay: (key?: string) => setWay((current) => (key ? current.filter((item) => item !== key) : [])),
  };
}
