import { memo, type ReactNode } from 'react';

type Shown = readonly unknown[];

const isPlain = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Equal, or two records with equal fields: a plan that is read again brings new objects with the same content. */
function sameValue(before: unknown, after: unknown): boolean {
  if (Object.is(before, after)) return true;
  if (!isPlain(before) || !isPlain(after)) return false;
  const names = Object.keys(before);
  return names.length === Object.keys(after).length && names.every((name) => Object.is(before[name], after[name]));
}

export function sameShown(before: Shown, after: Shown): boolean {
  return before.length === after.length && before.every((value, at) => sameValue(value, after[at]));
}

/**
 * V122 (NFR-122-04): a row that is drawn again only when something it shows
 * has changed, so one press in a plan of 500 tasks draws one row and not 500.
 * `shown` lists everything the row reads; its handlers come from
 * useLatestCallbacks, so a kept row never works with an old plan.
 */
export const KeptRow = memo(
  function KeptRow({ children }: Readonly<{ shown: Shown; children: () => ReactNode }>) {
    return children();
  },
  (before, after) => sameShown(before.shown, after.shown),
);
