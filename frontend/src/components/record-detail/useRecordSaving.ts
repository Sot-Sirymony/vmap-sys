import { useEffect, useRef, useState, type RefObject } from 'react';
import { useToast } from '../../context/ToastContext';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import { failureText } from '../../utils/formErrors';
import { useRecordDraft } from './useRecordDraft';

/** How long the Undo offer stays, as on the Timeline. */
const UNDO_MS = 10_000;

/**
 * V135 (FR-135-10 to FR-135-14): the changes of a record's window: kept together, sent by Save changes with Undo, and
 * asked about before they are lost. V142: one hook for every plan record.
 */
export function useRecordSaving<T extends { code: string }>({ name, record, off, window, send, onSaved, onClose, closeGuard }: {
  /** The record, such as "task-7". */
  name: string;
  record: T | null;
  /** Nothing can be changed. */
  off: boolean;
  window: RefObject<HTMLElement | null>;
  /** Saves these fields; it calls `sent` of the draft for what the server took. */
  send: (fields: Partial<T>) => Promise<void>;
  onSaved?: (fields: Partial<T>) => void;
  onClose?: () => void;
  /** Gets the drawer's way to close: it asks first when something is not saved. */
  closeGuard?: RefObject<(() => void) | null>;
}) {
  const { showToast } = useToast();
  const [discarding, setDiscarding] = useState(false);
  const action = useDialogAction();
  const draft = useRecordDraft<T>(name, record, off);
  const { changes, dirty } = draft;

  // Leaving with changes: they stay in this tab, and the person is told (FR-135-13).
  const leaving = useRef<string | null>(null);
  useEffect(() => { leaving.current = dirty && record ? record.code : null; }, [dirty, record]);
  useEffect(() => () => {
    if (leaving.current) showToast(tr('The changes to {code} are not saved yet. Open it again to go on.', { code: leaving.current }), { key: 'record-draft' });
  }, [showToast]);

  /** Cancel, Close, Escape and a press outside ask before changes are lost (FR-135-14). */
  function leave() {
    if (dirty) setDiscarding(true);
    else onClose?.();
  }
  useEffect(() => {
    if (!closeGuard) return undefined;
    closeGuard.current = leave;
    return () => { closeGuard.current = null; };
  });

  function discard() {
    leaving.current = null;
    draft.discard();
    action.close();
    setDiscarding(false);
    onClose?.();
  }

  /** The send of the latest render, so that Undo works on the record as it is now. */
  const latestSend = useRef(send);
  useEffect(() => { latestSend.current = send; });

  async function saveChanges() {
    // A date that cannot be right is shown at its field, and nothing is sent.
    const wrong = window.current?.querySelector<HTMLElement>('.record-columns [aria-invalid="true"]');
    if (wrong) {
      wrong.focus();
      return;
    }
    if (!record || !dirty) return;
    const next = Object.fromEntries(Object.entries(changes)
      .map(([field, value]) => [field, typeof value === 'string' ? value.trim() : value])) as Partial<T>;
    const before = Object.fromEntries(Object.keys(next).map((field) => [field, record[field as keyof T]])) as Partial<T>;
    if (!await action.run(() => send(next), tr('Could not save. Please try again.'))) return;
    showToast(tr('Changes saved.'), {
      duration: UNDO_MS, key: `record-${name}`,
      action: {
        label: tr('Undo'),
        onClick: () => {
          latestSend.current(before).catch((caught: unknown) => showToast(failureText(caught, tr('Could not save. Please try again.')), { kind: 'error' }));
        },
      },
    });
    onSaved?.(next);
  }

  return { draft, action, leave, saveChanges, discarding, discard, keepEditing: () => setDiscarding(false) };
}
