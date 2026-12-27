import { useCallback } from 'react';
import { useDrawerClaim } from '../in-place/InPlaceProvider';
import { RecordDrawer } from '../in-place/RecordDrawer';
import { useRecordsChanged } from '../in-place/recordsChanged';
import { useRecordStack } from '../in-place/useRecordStack';
import type { RecordKind } from './RecordDetail';

/**
 * BRD 47 (FR-47-12): the record detail drawer (BRD 41) for a page that shows goals, steps and tasks together, as the
 * Vision Map Tree does. The open record lives in the URL as `?open=<id>&openKind=<kind>`, so it can be linked and
 * survives a refresh. Closing it returns focus to the row that opened it. V121: linked records open in the same drawer.
 */
export function usePlanRecordDrawer(onChanged?: () => void) {
  const stack = useRecordStack();
  useDrawerClaim();
  useRecordsChanged(onChanged);
  const { openId, openKind, open: show, close } = stack;
  /** Opens a record; `focusBack` finds the element to focus once the drawer closes. */
  const open = useCallback((kind: RecordKind, id: number, focusBack?: () => HTMLElement | null | undefined) =>
    show(kind, id, { focusBack }), [show]);
  const drawer = <RecordDrawer stack={stack} options={{ onChanged }} />;
  return { openId, openKind, open, close, drawer };
}
