import { useState } from 'react';
import Box from '@mui/material/Box';
import { archiveDream, permanentlyDeleteDream } from '../../../api/dreamApi';
import { archiveGoal, permanentlyDeleteGoal } from '../../../api/goalApi';
import { archiveStep, permanentlyDeleteStep } from '../../../api/stepApi';
import { archiveTask, permanentlyDeleteTask } from '../../../api/taskApi';
import { useArchive } from '../../../context/ArchiveContext';
import { tr } from '../../../i18n/translate';
import type { TaskItem, VisionStep } from '../../../types/vision';
import { Button } from '../../common/Button';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import { deleteManyDetail, PLAN_KIND } from '../../../utils/archiveTexts';
import { bulkFailure, runForEach } from '../../../utils/bulkResult';
import { everySelected, topLevelSelection, type SelectedItem } from '../selectionArchive';

/** Visible to screen readers only. */
export const SCREEN_READER_ONLY = {
  position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0,
} as const;

type Props = {
  token: string;
  selected: string[];
  setSelected: (update: (current: string[]) => string[]) => void;
  /** Whether each row the Tree shows is archived, keyed like the tick boxes. */
  rowArchived: Map<string, boolean>;
  steps: VisionStep[];
  tasks: TaskItem[];
  selectMode: boolean;
  onLeaveSelect: () => void;
  onDataChange: () => Promise<void>;
  onDreamPermanentlyDeleted?: () => void;
  /** V94: a row's code and title, for the list of rows that could not be changed. */
  nameOf: (item: SelectedItem) => string;
  /** Errors that belong to no single row go above the Tree (FR-47-13). */
  onError: (message: string) => void;
};

/** V94: one question about the ticked rows, from asking to the last row done. */
type Asked = {
  action: 'archive' | 'delete';
  /** The ticked rows; `total` leaves out rows that go with a ticked row above them. */
  count: number;
  total: number;
  left: { item: SelectedItem; name: string }[];
  failed: boolean;
  /** V102 (FR-102-10): how much goes with the rows, once it is known. */
  detail?: string;
};

const sendFor = (action: 'archive' | 'delete') => (action === 'archive'
  ? { dream: archiveDream, goal: archiveGoal, step: archiveStep, task: archiveTask }
  : { dream: permanentlyDeleteDream, goal: permanentlyDeleteGoal, step: permanentlyDeleteStep, task: permanentlyDeleteTask });

const planItems = (items: SelectedItem[]) => items.map(({ kind, id }) => ({ kind: PLAN_KIND[kind], id }));
const rowKey = ({ kind, id }: SelectedItem) => `${kind[0]}${id}`;

/**
 * V29 AR-FR-07/08, V38.15 and FR-47-08: the bar for ticked rows. It shows
 * while Select is on, or once a row is ticked from its hover box. Archive
 * covers active rows; Restore and Delete permanently cover archived ones.
 * The confirms are the ones BRD 29 set.
 */
export function TreeSelectionBar({
  token, selected, setSelected, rowArchived, steps, tasks, selectMode, onLeaveSelect, onDataChange, onDreamPermanentlyDeleted, nameOf, onError,
}: Props) {
  const [asked, setAsked] = useState<Asked | null>(null);
  const archives = useArchive();
  const active = selected.filter((key) => rowArchived.get(key) === false);
  const archived = selected.filter((key) => rowArchived.get(key) === true);

  function ask(action: Asked['action'], ticked: string[]) {
    const items = topLevelSelection(ticked, steps, tasks);
    setAsked({ action, count: ticked.length, total: items.length, left: items.map((item) => ({ item, name: nameOf(item) })), failed: false });
    if (action === 'delete') {
      // The general warning stays when the numbers cannot be read.
      deleteManyDetail(token, planItems(items)).then((detail) => setAsked((current) => current && { ...current, detail })).catch(() => undefined);
    }
  }

  /**
   * V94 (FR-94-27 to FR-94-30): the question waits for every row. Rows that
   * worked are no longer ticked; the rest are listed with the reason, stay
   * ticked, and Try again repeats only those.
   */
  async function confirm({ action, count, total, left }: Asked) {
    const result = await runForEach(left.map((_row, index) => index), (index) => sendFor(action)[left[index].item.kind](token, left[index].item.id),
      tr('Something went wrong. Please try again.'));
    const kept = result.failed.map(({ id }) => rowKey(left[id].item));
    // A row under a kept row goes with it, so it stays ticked too.
    const staysTicked = (key: string) => kept.length > 0 && topLevelSelection([...kept, key], steps, tasks).length === kept.length;
    const ticked = action === 'archive' ? active : archived;
    if (action === 'delete' && left[0]?.item.kind === 'dream' && kept.length === 0) {
      setSelected(() => []);
      onDreamPermanentlyDeleted?.();
      return;
    }
    setSelected((current) => current.filter((key) => !ticked.includes(key) || staysTicked(key)));
    if (action === 'archive' && result.done.length > 0) {
      // V102 (FR-102-29): each row keeps its own group; Undo brings back all of them.
      archives.announceArchived({
        token, items: planItems(result.done.map((index) => left[index].item)), message: tr('Archived.'), onChanged: onDataChange,
      });
    }
    await onDataChange();
    if (kept.length > 0) {
      setAsked({ action, count, total, left: result.failed.map(({ id }) => left[id]), failed: true });
      const counts = { done: total - kept.length, total };
      const summary = action === 'archive' ? tr('{done} of {total} archived.', counts) : tr('{done} of {total} deleted.', counts);
      throw bulkFailure(summary, result.failed, (index) => left[index].name);
    }
  }

  /** V38.15 and V102 (FR-102-28): restores every ticked archived row, with what was archived together, in one request. */
  async function restoreSelection() {
    try {
      await archives.restore({
        token, items: planItems(everySelected(archived)), topItems: planItems(topLevelSelection(archived, steps, tasks)), onChanged: onDataChange,
      });
      setSelected((current) => current.filter((key) => !archived.includes(key)));
    } catch (error) {
      onError(error instanceof Error ? error.message : tr('Unable to restore.'));
    }
  }

  const showBar = selectMode || selected.length > 0;
  return (
    <>
      {/* Announces the count to screen readers; the bar shows it on screen. */}
      <Box component="span" role="status" aria-live="polite" sx={SCREEN_READER_ONLY}>
        {selected.length > 0 ? tr('{count} selected', { count: selected.length }) : ''}
      </Box>
      {showBar && (
        <Box className="map-select-bar" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
          <span aria-hidden="true">
            {selected.length > 0 ? tr('{count} selected', { count: selected.length }) : tr('Tick the rows to archive, restore or delete.')}
          </span>
          {active.length > 0 && (
            <Button type="button" variant="danger" onClick={() => ask('archive', active)}>
              {tr('Archive selected ({count})', { count: active.length })}
            </Button>
          )}
          {archived.length > 0 && (
            <>
              <Button type="button" onClick={() => void restoreSelection()}>
                {tr('Restore selected ({count})', { count: archived.length })}
              </Button>
              <Button type="button" variant="dangerOutline" onClick={() => ask('delete', archived)}>
                {tr('Delete permanently ({count})', { count: archived.length })}
              </Button>
            </>
          )}
          {selected.length > 0 && (
            <Button type="button" variant="secondary" onClick={() => setSelected(() => [])}>{tr('Clear')}</Button>
          )}
          {selectMode && <Button type="button" variant="secondary" onClick={onLeaveSelect}>{tr('Done')}</Button>}
        </Box>
      )}
      {asked && (
        <ConfirmDialog
          title={asked.action === 'archive' ? tr('Archive selected') : tr('Delete permanently')}
          message={asked.action === 'archive'
            ? tr('Archive {count} item(s)? Everything under them is archived too. Everything can be restored later with "Show archived".', { count: asked.count })
            : [tr('Delete {count} archived item(s) for good? Everything under them is deleted too. This cannot be undone.', { count: asked.count }), asked.detail]
              .filter(Boolean).join(' ')}
          confirmLabel={asked.action === 'archive' ? tr('Archive') : tr('Delete permanently')}
          busyLabel={asked.action === 'archive' ? tr('Archiving...') : tr('Deleting...')}
          retryLabel={tr('Try again')}
          cancelLabel={asked.failed ? tr('Close') : undefined}
          danger
          onConfirm={() => confirm(asked)}
          onClose={() => setAsked(null)}
        />
      )}
    </>
  );
}
