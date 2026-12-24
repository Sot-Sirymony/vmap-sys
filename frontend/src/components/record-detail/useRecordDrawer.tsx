import { useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router';
import Drawer from '@mui/material/Drawer';
import { useAuth } from '../../context/AuthContext';
import { PartErrorBoundary } from '../common/PartErrorBoundary';
import { RecordDetail, type RecordKind } from './RecordDetail';

/**
 * BRD 41 §5.1 — the record detail as a side drawer over a list. The open
 * record lives in the URL (`?open=<id>`), so the drawer can be linked and
 * survives a refresh. Closing it (Esc, the close button or the backdrop)
 * removes the parameter and returns focus to the row or card that opened it.
 */
export function useRecordDrawer(kind: RecordKind, onChanged?: () => void) {
  const { token, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const opener = useRef<HTMLElement | null>(null);
  const raw = searchParams.get('open');
  const openId = raw && /^\d+$/.test(raw) ? Number(raw) : null;

  const open = useCallback((id: number) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const next = new URLSearchParams(searchParams);
    next.set('open', String(id));
    setSearchParams(next);
  }, [searchParams, setSearchParams]);

  const close = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete('open');
    setSearchParams(next, { replace: true });
    const target = opener.current;
    setTimeout(() => target?.focus(), 0);
  }, [searchParams, setSearchParams]);

  const drawer = openId !== null && token ? (
    <Drawer
      anchor="right"
      open
      onClose={close}
      slotProps={{ paper: { className: 'record-drawer', role: 'dialog', 'aria-modal': true } as object }}
    >
      <PartErrorBoundary>
      <RecordDetail kind={kind} id={openId} token={token} userName={user?.fullName} variant="drawer" onClose={close} onChanged={onChanged} />
      </PartErrorBoundary>
    </Drawer>
  ) : null;

  return { openId, open, close, drawer };
}
