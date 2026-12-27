import { useRef } from 'react';
import { useOptionalToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { movedMessage, type Reordered } from '../../utils/reorder';

export type OnReorder = (movedId: number, targetId: number) => Promise<Reordered | false>;

/**
 * V116 (FR-116-16 to FR-116-18): Move up and Move down by one place, from the
 * menu or with Alt and an arrow. The message says the new place and has Undo;
 * a refused move says nothing here, because the page shows the reason.
 */
export function useMoveByOne(onReorder: OnReorder | undefined) {
  const { showToast } = useOptionalToast();
  // The next press waits for the order it starts from.
  const busy = useRef(false);

  return async function moveByOne(id: number, targetId: number, delta: 1 | -1, place?: { position: number; count: number }) {
    if (!onReorder || busy.current) return;
    busy.current = true;
    try {
      const done = await onReorder(id, targetId);
      if (!done) return;
      const { position, count } = place ?? done;
      showToast(movedMessage(delta, position, count), {
        action: { label: tr('Undo'), onClick: () => void done.undo() }, duration: 8000, key: 'plan-order',
      });
    } finally {
      busy.current = false;
    }
  };
}
