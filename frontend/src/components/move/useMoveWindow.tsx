import { useState, type ReactNode } from 'react';
import { localDateIso } from '../../utils/localDate';
import { MoveDatesDialog, type MoveTarget } from './MoveDatesDialog';

/** V112 (FR-112-12): the window "Move dates" for a page: call `open`, and put `window` on the page. */
export function useMoveWindow(token: string | null | undefined, onChanged: () => unknown) {
  const [target, setTarget] = useState<MoveTarget | null>(null);
  const window: ReactNode = target && token
    ? <MoveDatesDialog token={token} today={localDateIso()} target={target} onChanged={onChanged} onClose={() => setTarget(null)} />
    : null;
  return { open: setTarget, window };
}

/** A timeline row as what the window moves. */
export const rowTarget = (row: { kind: 'dream' | 'goal' | 'step' | 'task'; id: number; title: string }): MoveTarget => ({
  kind: row.kind.toUpperCase() as MoveTarget['kind'], id: row.id, title: row.title,
});
