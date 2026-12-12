import { useCallback } from 'react';
import { createFollowUp, undoFollowUp } from '../api/followUpApi';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import type { FollowUp, FollowUpRequest } from '../types/vision';

/** How long the Undo button stays in the flag (FR-08; longer than 5 s so it can be reached on a phone, Q-44-4). */
export const UNDO_MS = 8000;

/**
 * V44 (FR-01, FR-08) — "Convert to next action" for any source: makes the
 * linked task or step (with its checklist, in one request), then shows
 * "Task created from {source}. Undo". Undo deletes the task and its link and
 * puts the source back as it was (the server allows it for two minutes, while
 * the task is untouched).
 */
export function useConvertToNextAction(token: string | null | undefined, onChanged: () => void | Promise<void>) {
  const { showToast } = useToast();

  return useCallback(async (request: FollowUpRequest, sourceName: string): Promise<FollowUp | null> => {
    if (!token) return null;
    const created = await createFollowUp(token, request);
    await onChanged();
    const what = created.kind === 'TASK' ? tr('Task') : tr('Step');
    showToast(tr('{what} created from {source}.', { what, source: sourceName }), {
      duration: UNDO_MS,
      action: {
        label: tr('Undo'),
        onClick: () => {
          void undoFollowUp(token, created.id)
            .then(async () => {
              await onChanged();
              showToast(tr('Undone.'));
            })
            .catch((error: unknown) => showToast(error instanceof Error ? error.message : tr('Could not undo.'), { kind: 'error' }));
        },
      },
    });
    return created;
  }, [token, onChanged, showToast]);
}
