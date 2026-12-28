import type { KeyboardEvent } from 'react';
import { tr } from '../i18n/translate';

/** V116 (FR-116-18): what a saved move says, and how to take it back. */
export type Reordered = { position: number; count: number; undo: () => Promise<boolean> };

/** Moves a record to the place of another, and saves the whole order. `send` answers false when it was refused. */
export async function saveMove(
  ids: number[], movedId: number, targetId: number, send: (order: number[]) => Promise<boolean>,
): Promise<Reordered | false> {
  const from = ids.indexOf(movedId);
  const to = ids.indexOf(targetId);
  if (from === -1 || to === -1 || from === to) return false;
  const order = [...ids];
  order.splice(from, 1);
  order.splice(to, 0, movedId);
  if (!(await send(order))) return false;
  return { position: to + 1, count: ids.length, undo: () => send(ids) };
}

/** FR-116-18: "Moved up. Now 2 of 5." */
export function movedMessage(delta: 1 | -1, position: number, count: number): string {
  return delta < 0
    ? tr('Moved up. Now {position} of {count}.', { position, count })
    : tr('Moved down. Now {position} of {count}.', { position, count });
}

/** FR-116-17: Alt + ↑ or Alt + ↓ on a row or a control in it; a field and a choice keep their own keys. */
export function moveKey(event: KeyboardEvent): 1 | -1 | null {
  if (event.defaultPrevented || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return null;
  const element = event.target as HTMLElement;
  // A menu or a window opened from the row is not in it, though React sends its keys here.
  if (!event.currentTarget.contains(element)) return null;
  if (element.closest('input:not([type="checkbox"]), textarea, select, [role="combobox"], [role="listbox"], [contenteditable="true"]')) return null;
  return event.key === 'ArrowUp' ? -1 : 1;
}

/** Lists whose order counts only under one parent: which rows belong together, and which may move where. */
export function orderWithin<T extends { id: number; archived: boolean }>(
  items: T[], parentOf: (item: T) => number, compare: (left: T, right: T) => number,
) {
  const byParent = new Map<number, number[]>();
  const idsOf = new Map<number, number[]>();
  for (const item of items.filter((one) => !one.archived).sort((left, right) => compare(left, right) || left.id - right.id)) {
    const ids = byParent.get(parentOf(item)) ?? [];
    byParent.set(parentOf(item), ids);
    ids.push(item.id);
    idsOf.set(item.id, ids);
  }
  /** The live records under the same parent, in order; none for an archived one. */
  const siblings = (id: number) => idsOf.get(id) ?? [];
  return {
    siblings,
    canDrag: (id: number) => siblings(id).length > 1,
    canDrop: (movedId: number, targetId: number) => movedId !== targetId && idsOf.has(movedId) && idsOf.get(movedId) === idsOf.get(targetId),
  };
}

/** The place the person gave a record; one without a place comes last. */
export const bySortOrder = (left: { sortOrder?: number | null }, right: { sortOrder?: number | null }) => (
  (left.sortOrder ?? Number.MAX_SAFE_INTEGER) - (right.sortOrder ?? Number.MAX_SAFE_INTEGER)
);
