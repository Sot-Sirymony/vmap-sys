import { useCallback } from 'react';
import { useDrawerClaim } from '../in-place/InPlaceProvider';
import { RecordDrawer } from '../in-place/RecordDrawer';
import { useRecordsChanged } from '../in-place/recordsChanged';
import { useRecordStack } from '../in-place/useRecordStack';
import type { DrawerKind } from '../in-place/target';

/**
 * BRD 41 §5.1 — the record detail as a side drawer over a list of one kind. The open record lives in the URL
 * (`?open=<id>`), so the drawer can be linked and survives a refresh. Closing it returns focus to the row or card
 * that opened it. V121: linked records of any kind open in the same drawer.
 */
export function useRecordDrawer(kind: DrawerKind, onChanged?: () => void) {
  const stack = useRecordStack(kind);
  useDrawerClaim();
  useRecordsChanged(onChanged);
  const { openId, open: show, close } = stack;
  const open = useCallback((id: number) => show(kind, id), [show, kind]);
  const drawer = <RecordDrawer stack={stack} options={{ onChanged }} />;
  return { openId, open, openRecord: show, close, drawer };
}
