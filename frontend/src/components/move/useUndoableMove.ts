import { undoDateMove, type DateMoveResult } from '../../api/dateMoveApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { keptText } from './moveText';

/** How long the Undo offer stays (FR-112-15). */
const UNDO_MS = 10_000;

/** Says what was saved and offers one Undo for all of it. `afterUndo` reads the page again. */
export function useUndoableMove(token: string) {
  const { showToast } = useToast();
  return (result: DateMoveResult, message: string, afterUndo: () => unknown) => {
    const { undoToken } = result;
    showToast(message, {
      duration: UNDO_MS,
      action: undoToken ? {
        label: tr('Undo'),
        onClick: () => {
          undoDateMove(token, undoToken)
            .then(async ({ kept }) => {
              await afterUndo();
              if (kept.length) showToast(keptText(kept), { kind: 'warning' });
            })
            .catch(() => showToast(tr('Could not undo the change.'), { kind: 'error' }));
        },
      } : undefined,
    });
  };
}
