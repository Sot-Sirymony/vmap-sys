import { useRef } from 'react';
import { undoMessageSent } from '../../api/communicationApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { MessageSentResult } from '../../types/vision';
import { changeNote } from './changeNotes';

/** FR-48-12: how long Undo is offered. */
export const UNDO_MS = 8000;

/**
 * V48 (FR-48-12), V106 (FR-106-15): what every way of marking a message as
 * sent says afterwards: each status that changed, with Undo for 8 seconds.
 * `onChanged` reads the page again; the one of the latest render is used.
 */
export function useSentUndo(token: string | null, onChanged: () => void) {
  const { showToast } = useToast();
  const latest = useRef(onChanged);
  latest.current = onChanged;

  /** Shows the note. Returns it with its Undo, which runs at most once wherever it is pressed. */
  return (messageId: number, result: MessageSentResult, onUndo?: { started: () => void; done: (text: string) => void }) => {
    const note = changeNote(result.changes);
    let used = false;
    const undo = () => {
      if (used || !token) {
        return;
      }
      used = true;
      onUndo?.started();
      undoMessageSent(token, messageId, result.undo)
        .then(() => {
          const text = tr('Undone. The message is a draft again.');
          onUndo?.done(text);
          showToast(text, { kind: 'info' });
          latest.current();
        })
        .catch((error: unknown) => showToast(error instanceof Error ? error.message : tr('Could not undo.'), { kind: 'error' }));
    };
    showToast(note, { duration: UNDO_MS, action: { label: tr('Undo'), onClick: undo } });
    return { note, undo };
  };
}
