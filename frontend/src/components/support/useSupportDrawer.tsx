import { useCallback, type ReactNode } from 'react';
import type { SupportKind } from '../../types/vision';
import { useDrawerClaim } from '../in-place/InPlaceProvider';
import { RecordDrawer } from '../in-place/RecordDrawer';
import { useRecordsChanged } from '../in-place/recordsChanged';
import { useRecordStack } from '../in-place/useRecordStack';

/**
 * V48 (FR-48-04): an obstacle, helper, partner or message in the record drawer. The open record lives in the URL
 * (`?open=<id>&openKind=<kind>`), so it can be linked and survives a refresh; the story links move between records.
 * Closing returns focus to whatever opened the drawer (NFR-48-02). V121: steps and tasks open in it too.
 */
export function useSupportDrawer(options: {
  onEdit?: (kind: SupportKind, id: number) => boolean;
  onChanged?: () => void;
  extraActions?: (kind: SupportKind, id: number) => ReactNode;
} = {}) {
  const stack = useRecordStack();
  useDrawerClaim();
  useRecordsChanged(options.onChanged);
  const { openId, openKind, open: show, close } = stack;
  const open = useCallback((kind: SupportKind, id: number) => show(kind, id), [show]);
  const drawer = <RecordDrawer stack={stack} options={options} />;
  return { openId, openKind, open, close, drawer };
}
