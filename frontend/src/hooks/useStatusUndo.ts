import { useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import { ChangedElsewhere, undoStatusChange, type StatusChange } from '../utils/statusChange';

/**
 * V100 (FR-100-20 to FR-100-23): the message after a change of status, with
 * Undo. It stays until it is closed or the page changes (D-100-5). A change
 * made elsewhere since then is never overwritten: Undo then only says so.
 * `onSettled` reads the page again; it is told whether anything was undone.
 */
export function useStatusUndo(token: string | null | undefined) {
  const { showToast, dropFollowUps } = useToast();
  return useCallback((message: string, change: StatusChange | null, onSettled: (undone: boolean) => void) => {
    if (!change) {
      showToast(message);
      return;
    }
    const { title } = change.after;
    const undo = async () => {
      if (!token) return;
      dropFollowUps();
      try {
        await undoStatusChange(token, change);
        showToast(tr('Undone: {title}', { title }), { kind: 'info' });
        onSettled(true);
      } catch (error) {
        if (error instanceof ChangedElsewhere) {
          showToast(tr('"{title}" was changed elsewhere, so nothing was undone.', { title }), { kind: 'warning' });
          onSettled(false);
          return;
        }
        showToast(error instanceof Error ? tr(error.message) : tr('Unable to undo this.'), {
          kind: 'error', untilPageChange: true, action: { label: tr('Try again'), onClick: () => void undo() },
        });
      }
    };
    showToast(message, { untilPageChange: true, action: { label: tr('Undo'), onClick: () => void undo() } });
  }, [token, showToast, dropFollowUps]);
}
