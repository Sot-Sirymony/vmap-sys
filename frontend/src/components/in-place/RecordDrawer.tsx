import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import Drawer from '@mui/material/Drawer';
import { useAuth } from '../../context/AuthContext';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { lazyPart } from '../common/lazyPart';
import { Loading } from '../common/Loading';
import { PartErrorBoundary } from '../common/PartErrorBoundary';
import { RecordDetail } from '../record-detail/RecordDetail';
import type { RecordPlan } from '../record-detail/recordPlan';
import { RecordTheme, useRecordLook } from '../record-detail/RecordLook';
import { RECORD_PLACE_ID } from '../record-detail/RecordWay';
import type { SupportKind } from '../../types/vision';
import { useFormLayer } from '../common/Modal';
import { InPlaceContext, useInPlace, type InPlace } from './InPlaceContext';
import { useRecordsChanged } from './recordsChanged';
import type { RecordStack } from './useRecordStack';

// Read only when one is opened: every page with a drawer stays light (V142, V130).
const DreamRecord = lazyPart(() => import('../record-detail/DreamRecord').then((module) => ({ default: module.DreamRecord })));
const AreaRecord = lazyPart(() => import('../record-detail/AreaRecord').then((module) => ({ default: module.AreaRecord })));
const SupportRecordView = lazyPart(() => import('../support/SupportRecordView').then((module) => ({ default: module.SupportRecordView })));

export type DrawerOptions = {
  onChanged?: () => void;
  extraActions?: (kind: SupportKind, id: number) => ReactNode;
};

/** V115: another record took the place of this one, so its title gets the focus and is read out with its place. */
function useTitleFocus(shown: string | null) {
  const paper = useRef<HTMLDivElement>(null);
  const before = useRef<string | null>(null);

  useEffect(() => {
    const first = before.current === null || before.current === shown;
    before.current = shown;
    if (shown === null || first) return undefined;
    const focusTitle = () => {
      const title = paper.current?.querySelector('h1');
      if (!title) return false;
      title.tabIndex = -1;
      if (paper.current?.querySelector(`#${RECORD_PLACE_ID}`)) title.setAttribute('aria-describedby', RECORD_PLACE_ID);
      title.focus();
      return true;
    };
    if (focusTitle() || !paper.current) return undefined;
    const waiting = new MutationObserver(() => focusTitle() && waiting.disconnect());
    waiting.observe(paper.current, { childList: true, subtree: true });
    return () => waiting.disconnect();
  }, [shown]);

  return paper;
}

/** FR-121-01: the one drawer, for a vision area, dream (V142), goal, step, task, blocker, helper, partner or message. */
export function RecordDrawer({ stack, options = {} }: Readonly<{ stack: RecordStack; options?: DrawerOptions }>) {
  const { token, user } = useAuth();
  const outer = useInPlace();
  const formWindow = useFormLayer();
  const { openId, openKind, trail, open, back, close } = stack;
  const look = useRecordLook();
  const [expanded, setExpanded] = useState(false);
  // V135: a record with changes that are not saved asks first.
  const guard = useRef<(() => void) | null>(null);
  const paper = useTitleFocus(openId === null ? null : `${openKind}-${openId}`);
  // V115 (NFR-115-03): the plan is read once while the drawer is open, and again after a change.
  const plan = useRef<RecordPlan | null>(null);
  const forgetPlan = () => { plan.current = null; };
  useRecordsChanged(forgetPlan);
  useEffect(() => {
    if (openId === null) forgetPlan();
  }, [openId]);
  // Inside the drawer, another record takes the place of this one.
  const inPlace = useMemo(() => ({ ...outer, show: (kind: Parameters<typeof open>[0], id: number, from?: string) => open(kind, id, { from }) }) as InPlace,
    [outer, open]);
  if (formWindow || openId === null || !openKind || !token) return null;
  const planKind = openKind === 'goal' || openKind === 'step' || openKind === 'task';
  const topKind = openKind === 'dream' || openKind === 'area';
  const windowProps = {
    id: openId, token, onClose: close, onChanged: options.onChanged, kept: plan,
    expanded, onExpand: () => setExpanded((wide) => !wide), closeGuard: guard,
  };
  const topName = openKind === 'dream' ? tr('Dream') : tr('Vision Area');
  const backTo = trail[trail.length - 1];
  return (
    <InPlaceContext.Provider value={inPlace}>
      <RecordTheme look={look}>
      <Drawer anchor="right" open onClose={() => (guard.current ?? close)()}
        // Level with the windows, so that the one opened last is on top.
        sx={{ zIndex: (theme) => theme.zIndex.modal }}
        slotProps={{ backdrop: { className: 'record-backdrop' }, paper: { ref: paper, className: `record-drawer${expanded ? ' record-drawer--wide' : ''} ${look.surface.className}`, style: look.surface.style, role: 'dialog', 'aria-modal': true,
          ...(topKind && { 'aria-label': topName }),
          ...(!planKind && !topKind && { 'aria-labelledby': 'support-record-title' }) } as object }}>
        {trail.length > 0 && (
          <button type="button" className="record-drawer__back" onClick={back}>
            <ChevronLeft size={ICON_SIZE.inline} aria-hidden /> {backTo ? tr('Back to {name}', { name: backTo }) : tr('Back')}
          </button>
        )}
        <PartErrorBoundary>
          <Suspense fallback={<div className="record-detail record-detail--message"><Loading /></div>}>
            {openKind === 'dream' && <DreamRecord key={`dream-${openId}`} {...windowProps} />}
            {openKind === 'area' && <AreaRecord key={`area-${openId}`} {...windowProps} />}
            {(openKind === 'goal' || openKind === 'step' || openKind === 'task') && (
              <RecordDetail key={`${openKind}-${openId}`} kind={openKind} userName={user?.fullName} variant="drawer" {...windowProps} />
            )}
            {openKind !== 'dream' && openKind !== 'area' && openKind !== 'goal' && openKind !== 'step' && openKind !== 'task' && (
              <SupportRecordView key={`${openKind}-${openId}`} token={token} kind={openKind} id={openId} onClose={close}
                onOpen={(kind, id) => open(kind, id)}
                onChanged={() => { forgetPlan(); options.onChanged?.(); }} extraActions={options.extraActions} />
            )}
          </Suspense>
        </PartErrorBoundary>
      </Drawer>
      </RecordTheme>
    </InPlaceContext.Provider>
  );
}
