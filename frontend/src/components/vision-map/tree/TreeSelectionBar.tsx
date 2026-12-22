import { useState } from 'react';
import Box from '@mui/material/Box';
import { archiveDream, permanentlyDeleteDream, restoreDream } from '../../../api/dreamApi';
import { archiveGoal, permanentlyDeleteGoal, restoreGoal } from '../../../api/goalApi';
import { archiveStep, permanentlyDeleteStep, restoreStep } from '../../../api/stepApi';
import { archiveTask, permanentlyDeleteTask, restoreTask } from '../../../api/taskApi';
import { tr } from '../../../i18n/translate';
import type { TaskItem, VisionStep } from '../../../types/vision';
import { Button } from '../../common/Button';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import { everySelected, topLevelSelection } from '../selectionArchive';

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
  /** Errors that belong to no single row go above the Tree (FR-47-13). */
  onError: (message: string) => void;
};

/**
 * V29 AR-FR-07/08, V38.15 and FR-47-08: the bar for ticked rows. It shows
 * while Select is on, or once a row is ticked from its hover box. Archive
 * covers active rows; Restore and Delete permanently cover archived ones.
 * The confirms are the ones BRD 29 set.
 */
export function TreeSelectionBar({
  token, selected, setSelected, rowArchived, steps, tasks, selectMode, onLeaveSelect, onDataChange, onDreamPermanentlyDeleted, onError,
}: Props) {
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const active = selected.filter((key) => rowArchived.get(key) === false);
  const archived = selected.filter((key) => rowArchived.get(key) === true);

  async function archiveSelection() {
    setConfirmArchive(false);
    const items = topLevelSelection(active, steps, tasks);
    let done = 0;
    try {
      for (const item of items) {
        if (item.kind === 'dream') await archiveDream(token, item.id);
        else if (item.kind === 'goal') await archiveGoal(token, item.id);
        else if (item.kind === 'step') await archiveStep(token, item.id);
        else await archiveTask(token, item.id);
        done += 1;
      }
    } catch {
      onError(tr('Archived {done} of {total}. The rest could not be archived.', { done, total: items.length }));
    }
    setSelected((current) => current.filter((key) => !active.includes(key)));
    await onDataChange();
  }

  /** V38.15: restores every ticked archived row, parents first (restoring does not cascade down). */
  async function restoreSelection() {
    const items = everySelected(archived);
    let done = 0;
    try {
      for (const item of items) {
        if (item.kind === 'dream') await restoreDream(token, item.id);
        else if (item.kind === 'goal') await restoreGoal(token, item.id);
        else if (item.kind === 'step') await restoreStep(token, item.id);
        else await restoreTask(token, item.id);
        done += 1;
      }
    } catch {
      onError(tr('Restored {done} of {total}. The rest could not be restored.', { done, total: items.length }));
    }
    setSelected((current) => current.filter((key) => !archived.includes(key)));
    await onDataChange();
  }

  /** V38.15: deletes every ticked archived row for good; a row under a ticked row goes with it. */
  async function deleteSelection() {
    setConfirmDelete(false);
    const items = topLevelSelection(archived, steps, tasks);
    let done = 0;
    try {
      for (const item of items) {
        if (item.kind === 'dream') {
          await permanentlyDeleteDream(token, item.id);
          setSelected(() => []);
          onDreamPermanentlyDeleted?.();
          return;
        }
        if (item.kind === 'goal') await permanentlyDeleteGoal(token, item.id);
        else if (item.kind === 'step') await permanentlyDeleteStep(token, item.id);
        else await permanentlyDeleteTask(token, item.id);
        done += 1;
      }
    } catch {
      onError(tr('Deleted {done} of {total}. The rest could not be deleted.', { done, total: items.length }));
    }
    setSelected((current) => current.filter((key) => !archived.includes(key)));
    await onDataChange();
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
            <Button type="button" variant="danger" onClick={() => setConfirmArchive(true)}>
              {tr('Archive selected ({count})', { count: active.length })}
            </Button>
          )}
          {archived.length > 0 && (
            <>
              <Button type="button" onClick={() => void restoreSelection()}>
                {tr('Restore selected ({count})', { count: archived.length })}
              </Button>
              <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)}>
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
      {confirmArchive && (
        <ConfirmDialog
          title={tr('Archive selected')}
          message={tr('Archive {count} item(s)? Everything under them is archived too. Everything can be restored later with "Show archived".', { count: active.length })}
          confirmLabel={tr('Archive')}
          danger
          onConfirm={() => void archiveSelection()}
          onClose={() => setConfirmArchive(false)}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          title={tr('Delete permanently')}
          message={tr('Delete {count} archived item(s) for good? Everything under them is deleted too. This cannot be undone.', { count: archived.length })}
          confirmLabel={tr('Delete permanently')}
          danger
          onConfirm={() => void deleteSelection()}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}
