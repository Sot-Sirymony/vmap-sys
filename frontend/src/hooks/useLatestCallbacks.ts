import { useLayoutEffect, useRef, useState } from 'react';

type Callback = (...args: never[]) => unknown;

/**
 * The same functions for the whole life of the component, each running its
 * newest version when it is called. For handlers of rows that are not drawn
 * again (NFR-122-04). Call them from events only, never while drawing.
 */
export function useLatestCallbacks<T extends Record<string, Callback>>(callbacks: T): T {
  const latest = useRef(callbacks);
  useLayoutEffect(() => {
    latest.current = callbacks;
  });
  const [stable] = useState(() => Object.fromEntries(
    Object.keys(callbacks).map((name) => [name, (...args: never[]) => latest.current[name](...args)]),
  ) as T);
  return stable;
}
