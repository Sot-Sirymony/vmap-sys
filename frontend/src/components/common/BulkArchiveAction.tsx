import { useRef, useState } from 'react';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { tr } from '../../i18n/translate';
import { bulkFailure, type BulkResult } from '../../utils/bulkResult';

type BulkItem = { id: number; archived: boolean; code?: string; title?: string; name?: string; subject?: string | null; reviewType?: string };

type BulkArchiveActionProps = {
  selectedIds: Set<number>;
  /** V94 (FR-94-28): called with the selection left over: the records that worked are no longer selected. */
  onSelectionChange: (selectedIds: Set<number>) => void;
  /** The rows currently loaded, used to tell which selected rows are archived. */
  items: BulkItem[];
  /** Plural entity name for the confirmation text, e.g. "goals". */
  entityLabel: string;
  /** V95 (FR-95-33): the word for one record, when `entityLabel` is a plain plural. */
  singularLabel?: string;
  onArchive: (ids: number[]) => Promise<BulkResult>;
  onRestore?: (ids: number[]) => Promise<BulkResult>;
  /** V102: Restore starts at once; it can be undone, and asks itself about older records. */
  restoreDirectly?: boolean;
  /** V102 (FR-102-10): how many goals, steps and tasks go with the chosen records. */
  deleteDetail?: (ids: number[]) => Promise<string>;
  onDeletePermanently?: (ids: number[]) => Promise<BulkResult>;
  /** V108 (FR-108-23): what else archiving these records does, such as links that stop. */
  archiveDetail?: (ids: number[]) => Promise<string>;
};

type PendingAction = 'archive' | 'restore' | 'delete';

/** One confirmed bulk action, from its question to the last record. */
type Run = {
  action: PendingAction;
  total: number;
  /** The records still to do; after a part failure, only the ones that failed. */
  left: number[];
  /** Kept from the start, because a record that worked leaves the list. */
  names: Map<number, string>;
};

function nameOf(item: BulkItem) {
  return [item.code, item.title ?? item.name ?? item.subject].filter(Boolean).join(' · ') || `#${item.id}`;
}

/**
 * Archive-lifecycle buttons for a DataTable selection toolbar. Active rows in
 * the selection can be archived (a soft delete); archived rows (visible with
 * "Show archived") can be restored or permanently deleted. Each button acts
 * only on the part of the selection it applies to, so a mixed selection is safe.
 *
 * V94 (FR-94-27 to FR-94-30): the question stays open until every record is
 * answered. When some fail it says how many worked, lists the rest with the
 * reason, and Try again repeats only those.
 */
export function BulkArchiveAction({ selectedIds, onSelectionChange, items, entityLabel, singularLabel = entityLabel, onArchive, onRestore, restoreDirectly = false, deleteDetail, archiveDetail, onDeletePermanently }: BulkArchiveActionProps) {
  const [run, setRun] = useState<Run | null>(null);
  const [failed, setFailed] = useState(false);
  const [detail, setDetail] = useState('');
  // The selection when an answer arrives, not when the question was asked.
  const selection = useRef(selectedIds);
  selection.current = selectedIds;

  const selectedRows = items.filter((item) => selectedIds.has(item.id));
  const activeRows = selectedRows.filter((item) => !item.archived);
  const archivedRows = selectedRows.filter((item) => item.archived);

  function ask(action: PendingAction, rows: BulkItem[]) {
    setFailed(false);
    setDetail('');
    const more = { archive: archiveDetail, restore: undefined, delete: deleteDetail }[action];
    if (more) {
      // The general warning stays when the numbers cannot be read.
      more(rows.map((item) => item.id)).then(setDetail).catch(() => undefined);
    }
    setRun({ action, total: rows.length, left: rows.map((item) => item.id), names: new Map(rows.map((item) => [item.id, nameOf(item)])) });
  }

  // V120 (FR-120-10): a restore with no question of its own shows on its button.
  const [restoring, setRestoring] = useState(false);

  async function restoreNow() {
    setRestoring(true);
    const result = await Promise.resolve(onRestore?.(archivedRows.map((item) => item.id))).finally(() => setRestoring(false));
    const worked = new Set(result?.done);
    onSelectionChange(new Set([...selection.current].filter((id) => !worked.has(id))));
  }

  async function confirm({ action, total, left, names }: Run) {
    const send = { archive: onArchive, restore: onRestore, delete: onDeletePermanently }[action];
    const result = await send?.(left) ?? { done: left, failed: [] };
    const worked = new Set(result.done);
    onSelectionChange(new Set([...selection.current].filter((id) => !worked.has(id))));
    if (result.failed.length > 0) {
      setRun({ action, total, left: result.failed.map(({ id }) => id), names });
      setFailed(true);
      const counts = { done: total - result.failed.length, total };
      const summary = {
        archive: tr('{done} of {total} archived.', counts),
        restore: tr('{done} of {total} restored.', counts),
        delete: tr('{done} of {total} deleted.', counts),
      }[action];
      throw bulkFailure(summary, result.failed, (id) => names.get(id) ?? '');
    }
  }

  const dialogs: Record<PendingAction, (count: number) => { title: string; message: string; confirmLabel: string; busyLabel: string; danger: boolean }> = {
    archive: (count) => ({
      title: tr('Archive selected'),
      message: tr('Archive {count} {items}? They can be restored later with "Show archived".', { count, items: tr(count === 1 ? singularLabel : entityLabel) }),
      confirmLabel: tr('Archive'),
      busyLabel: tr('Archiving...'),
      danger: true,
    }),
    restore: (count) => ({
      title: tr('Restore selected'),
      message: tr('Restore {count} archived {items}?', { count, items: tr(count === 1 ? singularLabel : entityLabel) }),
      confirmLabel: tr('Restore'),
      busyLabel: tr('Restoring...'),
      danger: false,
    }),
    delete: (count) => ({
      title: tr('Delete permanently'),
      message: tr('Permanently delete {count} archived {items} and everything under them? This cannot be undone.', { count, items: tr(count === 1 ? singularLabel : entityLabel) }),
      confirmLabel: tr('Delete permanently'),
      busyLabel: tr('Deleting...'),
      danger: true,
    }),
  };

  return (
    <>
      {activeRows.length > 0 && (
        <Button type="button" variant="danger" onClick={() => ask('archive', activeRows)}>
          {tr('Archive selected ({count})', { count: activeRows.length })}
        </Button>
      )}
      {onRestore && archivedRows.length > 0 && (
        <Button type="button" variant="secondary" busy={restoring} onClick={() => (restoreDirectly ? void restoreNow() : ask('restore', archivedRows))}>
          {tr('Restore selected ({count})', { count: archivedRows.length })}
        </Button>
      )}
      {onDeletePermanently && archivedRows.length > 0 && (
        <Button type="button" variant="dangerOutline" onClick={() => ask('delete', archivedRows)}>
          {tr('Delete permanently ({count})', { count: archivedRows.length })}
        </Button>
      )}
      {run && (
        <ConfirmDialog
          {...dialogs[run.action](run.total)}
          message={[dialogs[run.action](run.total).message, detail].filter(Boolean).join(' ')}
          retryLabel={tr('Try again')}
          cancelLabel={failed ? tr('Close') : undefined}
          onConfirm={() => confirm(run)}
          onClose={() => setRun(null)}
        />
      )}
    </>
  );
}
