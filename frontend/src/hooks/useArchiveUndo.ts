import { useCallback, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';

export type RowError = { id: number; message: string };

type Actions = {
  archive: (id: number) => Promise<unknown>;
  restore: (id: number) => Promise<unknown>;
  /** Reads the list again. */
  reload: () => Promise<unknown>;
};

/** What failed, and the reason the server gave. */
export function failed(what: string, error: unknown) {
  return error instanceof Error && error.message ? `${what} ${tr(error.message)}` : what;
}

/**
 * V107 (FR-107-01, FR-107-02, FR-107-05): archive without a question first, with Undo in the message, and restore.
 * An error names what failed and belongs to its entry, so the list stays in view.
 */
export function useArchiveUndo({ archive, restore, reload }: Actions) {
  const { showToast } = useToast();
  const [rowError, setRowError] = useState<RowError | null>(null);

  const bringBack = useCallback(async (id: number) => {
    setRowError(null);
    try {
      await restore(id);
      await reload();
      return true;
    } catch (error) {
      setRowError({ id, message: failed(tr('This entry could not be restored.'), error) });
      return false;
    }
  }, [restore, reload]);

  const undo = useCallback(async (id: number) => {
    try {
      await restore(id);
      showToast(tr('The entry is back.'), { kind: 'info', key: 'entry-archived' });
      await reload();
    } catch (error) {
      // The entry has left the list, so the message is the only place for this.
      showToast(failed(tr('This entry could not be restored.'), error), {
        kind: 'error', untilPageChange: true, key: 'entry-archived',
        action: { label: tr('Try again'), onClick: () => void undo(id) },
      });
    }
  }, [restore, reload, showToast]);

  /** The message with Undo, for a page that archives in its own way. */
  const announce = useCallback((id: number) => {
    showToast(tr('Archived.'), { untilPageChange: true, key: 'entry-archived', action: { label: tr('Undo'), onClick: () => void undo(id) } });
  }, [showToast, undo]);

  const putAway = useCallback(async (id: number) => {
    setRowError(null);
    try {
      await archive(id);
    } catch (error) {
      setRowError({ id, message: failed(tr('This entry could not be archived.'), error) });
      return false;
    }
    announce(id);
    await reload();
    return true;
  }, [archive, reload, announce]);

  return { rowError, archive: putAway, restore: bringBack, announce };
}
