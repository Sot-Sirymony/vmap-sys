import { useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router';
import Drawer from '@mui/material/Drawer';
import { useAuth } from '../../context/AuthContext';
import { PartErrorBoundary } from '../common/PartErrorBoundary';
import { RecordDetail, type RecordKind } from './RecordDetail';

const KINDS: RecordKind[] = ['goal', 'step', 'task'];

/**
 * BRD 47 (FR-47-12): the record detail drawer (BRD 41) for a page that shows
 * goals, steps and tasks together, as the Vision Map Tree does. The open
 * record lives in the URL as `?open=<id>&openKind=<goal|step|task>`, so it
 * can be linked and survives a refresh. Closing it returns focus to the row
 * that opened it.
 */
export function usePlanRecordDrawer(onChanged?: () => void) {
  const { token, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const returnTo = useRef<(() => HTMLElement | null | undefined) | null>(null);
  const raw = searchParams.get('open');
  const rawKind = searchParams.get('openKind') as RecordKind | null;
  const openId = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  const openKind = rawKind && KINDS.includes(rawKind) ? rawKind : null;

  /** Opens a record; `focusBack` finds the element to focus once the drawer closes. */
  const open = useCallback((kind: RecordKind, id: number, focusBack?: () => HTMLElement | null | undefined) => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    returnTo.current = focusBack ?? (() => opener);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      // A timeline link (?edit=goal-10, TL-FR-27) is used up once its record is open.
      next.delete('edit');
      next.set('open', String(id));
      next.set('openKind', kind);
      return next;
    });
  }, [setSearchParams]);

  const close = useCallback(() => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('open');
      next.delete('openKind');
      return next;
    }, { replace: true });
    const target = returnTo.current;
    setTimeout(() => target?.()?.focus(), 0);
  }, [setSearchParams]);

  const drawer = openId !== null && openKind && token ? (
    <Drawer
      anchor="right"
      open
      onClose={close}
      slotProps={{ paper: { className: 'record-drawer', role: 'dialog', 'aria-modal': true } as object }}
    >
      <PartErrorBoundary>
      <RecordDetail key={`${openKind}-${openId}`} kind={openKind} id={openId} token={token} userName={user?.fullName}
        variant="drawer" onClose={close} onChanged={onChanged} />
      </PartErrorBoundary>
    </Drawer>
  ) : null;

  return { openId, openKind, open, close, drawer };
}
