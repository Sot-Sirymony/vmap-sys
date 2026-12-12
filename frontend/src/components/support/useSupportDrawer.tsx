import { useCallback, useRef, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import Drawer from '@mui/material/Drawer';
import { useAuth } from '../../context/AuthContext';
import type { SupportKind } from '../../types/vision';
import { SupportRecordView } from './SupportRecordView';

const KINDS: SupportKind[] = ['obstacle', 'helper', 'partner', 'message'];

/**
 * V48 (FR-48-04): an obstacle, helper, partner or message in the record
 * drawer. The open record lives in the URL (`?open=<id>&openKind=<kind>`), so
 * it can be linked and survives a refresh; the story links move between
 * records. Closing returns focus to whatever opened the drawer (NFR-48-02).
 */
export function useSupportDrawer(options: {
  onEdit?: (kind: SupportKind, id: number) => boolean;
  onChanged?: () => void;
  extraActions?: (kind: SupportKind, id: number) => ReactNode;
} = {}) {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const opener = useRef<HTMLElement | null>(null);
  const rawId = searchParams.get('open');
  const rawKind = searchParams.get('openKind') as SupportKind | null;
  const openId = rawId && /^\d+$/.test(rawId) ? Number(rawId) : null;
  const openKind = rawKind && KINDS.includes(rawKind) ? rawKind : null;

  const open = useCallback((kind: SupportKind, id: number) => {
    if (openId === null) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set('open', String(id));
      next.set('openKind', kind);
      return next;
    });
  }, [openId, setSearchParams]);

  const close = useCallback(() => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('open');
      next.delete('openKind');
      return next;
    }, { replace: true });
    const target = opener.current;
    opener.current = null;
    setTimeout(() => target?.focus(), 0);
  }, [setSearchParams]);

  const drawer = openId !== null && openKind && token ? (
    <Drawer anchor="right" open onClose={close}
      slotProps={{ paper: { className: 'record-drawer', role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'support-record-title' } as object }}>
      <SupportRecordView key={`${openKind}-${openId}`} token={token} kind={openKind} id={openId} onClose={close} onOpen={open}
        onEdit={(kind, id) => {
          const handled = options.onEdit?.(kind, id) ?? false;
          if (handled) {
            close();
          }
          return handled;
        }}
        onChanged={options.onChanged} extraActions={options.extraActions} />
    </Drawer>
  ) : null;

  return { openId, openKind, open, close, drawer };
}
