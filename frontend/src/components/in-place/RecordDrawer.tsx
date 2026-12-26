import { useMemo, type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import Drawer from '@mui/material/Drawer';
import { useAuth } from '../../context/AuthContext';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { PartErrorBoundary } from '../common/PartErrorBoundary';
import { RecordDetail } from '../record-detail/RecordDetail';
import { SupportRecordView } from '../support/SupportRecordView';
import type { SupportKind } from '../../types/vision';
import { InPlaceContext, useInPlace } from './InPlaceContext';
import type { RecordStack } from './useRecordStack';

export type DrawerOptions = {
  onChanged?: () => void;
  onEdit?: (kind: SupportKind, id: number) => boolean;
  extraActions?: (kind: SupportKind, id: number) => ReactNode;
};

/** FR-121-01: the one drawer, for a goal, step, task, blocker, helper, partner or message. */
export function RecordDrawer({ stack, options = {} }: Readonly<{ stack: RecordStack; options?: DrawerOptions }>) {
  const { token, user } = useAuth();
  const outer = useInPlace();
  const { openId, openKind, trail, open, back, close } = stack;
  // Inside the drawer, another record takes the place of this one.
  const inPlace = useMemo(() => ({ ...outer, show: (kind: Parameters<typeof open>[0], id: number, from?: string) => open(kind, id, { from }) }),
    [outer, open]);
  if (openId === null || !openKind || !token) return null;
  const planKind = openKind === 'goal' || openKind === 'step' || openKind === 'task';
  const backTo = trail[trail.length - 1];
  return (
    <InPlaceContext.Provider value={inPlace}>
      <Drawer anchor="right" open onClose={close}
        // Level with the windows, so that the one opened last is on top.
        sx={{ zIndex: (theme) => theme.zIndex.modal }}
        slotProps={{ paper: { className: 'record-drawer', role: 'dialog', 'aria-modal': true,
          ...(!planKind && { 'aria-labelledby': 'support-record-title' }) } as object }}>
        {trail.length > 0 && (
          <button type="button" className="record-drawer__back" onClick={back}>
            <ChevronLeft size={ICON_SIZE.inline} aria-hidden /> {backTo ? tr('Back to {name}', { name: backTo }) : tr('Back')}
          </button>
        )}
        <PartErrorBoundary>
          {openKind === 'goal' || openKind === 'step' || openKind === 'task' ? (
            <RecordDetail key={`${openKind}-${openId}`} kind={openKind} id={openId} token={token} userName={user?.fullName}
              variant="drawer" onClose={close} onChanged={options.onChanged} />
          ) : (
            <SupportRecordView key={`${openKind}-${openId}`} token={token} kind={openKind} id={openId} onClose={close}
              onOpen={(kind, id) => open(kind, id)}
              onEdit={(kind, id) => {
                const handled = options.onEdit?.(kind, id) ?? false;
                if (handled) close();
                return handled;
              }}
              onChanged={options.onChanged} extraActions={options.extraActions} />
          )}
        </PartErrorBoundary>
      </Drawer>
    </InPlaceContext.Provider>
  );
}
