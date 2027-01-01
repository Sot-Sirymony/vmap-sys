import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { draftKey, readDraft, removeDraft, writeDraft } from '../utils/sessionDrafts';

/** What CrudModalForm needs to offer unsaved text, and to forget it after a save. */
export type FormDraft = {
  /** Text was found that is not in the form. */
  offered: boolean;
  restore: () => void;
  discard: () => void;
  /** Called when a save starts; the function it returns is for when it succeeded. */
  saving: () => () => void;
};

export type FormDraftConfig<T> = {
  /** Names the form, such as "goal". */
  name: string;
  /** The record being edited, or null for a new one. */
  id: number | string | null;
  /** V110: the record the form became while it was open. Its text is kept under that record from then on. */
  savedAs?: number | string | null;
  open: boolean;
  /** Everything the form holds, except what must not be kept (FR-98-18). */
  values: T;
  onRestore: (values: T) => void;
  /** For a new record: `values` without what the form fills in by itself after it has opened, such as the parent (FR-98-17). */
  counts?: (values: T) => unknown;
};

const same = (left: unknown, right: unknown) => written(left) === written(right);
const written = (value: unknown) => JSON.stringify(value, (_key, item: unknown) => (typeof item === 'string' ? item.trim() : item));

/**
 * V98 (FR-98-13 to FR-98-18, D-98-5): a create or edit form keeps its unsaved text for this tab, however it is closed,
 * and offers it the next time. What counts as typed is what differs from the values the form opened with.
 */
export function useFormDraft<T extends object>({ name, id, savedAs = id, open, values, onRestore, counts }: FormDraftConfig<T>): FormDraft {
  const { user } = useAuth();
  const key = open ? draftKey(user?.id, `${name}:${id ?? 'new'}`) : null;
  const keptAs = open ? draftKey(user?.id, `${name}:${savedAs ?? 'new'}`) : null;
  const [offer, setOffer] = useState<T | null>(null);
  /** One more for each form that starts again without closing ("Save & add another"). */
  const [round, setRound] = useState(0);
  const latest = useRef({ values, onRestore, counts });
  latest.current = { values, onRestore, counts };
  const startedWith = useRef(values);
  const waiting = useRef(false);

  function isTyped(found: T) {
    const compared = id === null && latest.current.counts ? latest.current.counts : (whole: T) => whole;
    return !same(compared(found), compared(startedWith.current));
  }

  useEffect(() => {
    startedWith.current = latest.current.values;
    const found = readDraft<T>(key);
    waiting.current = found !== null && isTyped(found);
    setOffer(waiting.current ? found : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, round]);

  useEffect(() => {
    if (!key) return;
    if (keptAs !== key) removeDraft(key);
    // What is typed now is the newest text; an older one that is still offered can be restored until the form closes.
    if (isTyped(values)) writeDraft(keptAs, values);
    else if (!waiting.current) removeDraft(keptAs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, keptAs, values]);

  const settle = useCallback(() => {
    waiting.current = false;
    setOffer(null);
  }, []);

  return {
    offered: offer !== null,
    restore: () => {
      settle();
      if (offer) latest.current.onRestore({ ...latest.current.values, ...offer });
    },
    discard: () => {
      settle();
      if (!isTyped(latest.current.values)) removeDraft(keptAs);
    },
    saving: () => () => {
      removeDraft(key);
      removeDraft(keptAs);
      setRound((current) => current + 1);
    },
  };
}
