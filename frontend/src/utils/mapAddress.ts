import type { MoveKind } from '../api/planMoveApi';

/** FR-115-17: the map of a dream with one item brought into view. It can be shared. */
export function mapAddress(dreamId: number, kind: MoveKind, id: number): string {
  return `/dreams/${dreamId}?show=${kind}-${id}`;
}

/** Kept with the step of the history, so that pressing Show again for the same item shows it again. */
export const showState = () => ({ keepFocus: true, shownAt: Date.now() });

/** The parameters of the map without the item it was asked to show, for going to another dream. */
export function withoutShow(search: string): string {
  const params = new URLSearchParams(search);
  params.delete('show');
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}
