import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { draftKey, readDraft, removeDraft, writeDraft } from '../utils/sessionDrafts';

/**
 * V71 (FR-71-18, FR-71-19): keeps a form's unsaved text while the user types
 * and, after a reload in the same tab, offers it back. `form` names the form
 * and the record ("dream:12", "dream:new"); pass null while the form is
 * closed.
 *
 * - `offer` is the text found from before, until the user restores or
 *   discards it. While it is offered nothing new is written, so typing first
 *   never loses it.
 * - `clear` is for a successful save or a cancel: the draft goes at once.
 */
export function useSessionDraft<T>(form: string | null, value: T, isEmpty: (value: T) => boolean) {
  const { user } = useAuth();
  const key = form ? draftKey(user?.id, form) : null;
  const [offer, setOffer] = useState<T | null>(null);
  const decided = useRef(true);
  const latest = useRef(value);
  latest.current = value;
  const emptyRef = useRef(isEmpty);
  emptyRef.current = isEmpty;

  // A new form (or record) looks for text left from before.
  useEffect(() => {
    const found = readDraft<T>(key);
    if (found !== null && !emptyRef.current(found) && JSON.stringify(found) !== JSON.stringify(latest.current)) {
      decided.current = false;
      setOffer(found);
    } else {
      decided.current = true;
      setOffer(null);
    }
  }, [key]);

  useEffect(() => {
    if (!key || !decided.current) return;
    if (emptyRef.current(value)) removeDraft(key);
    else writeDraft(key, value);
  }, [key, value]);

  const restore = useCallback((): T | null => {
    const found = offer;
    decided.current = true;
    setOffer(null);
    return found;
  }, [offer]);

  const discard = useCallback(() => {
    decided.current = true;
    setOffer(null);
    removeDraft(key);
  }, [key]);

  return { offer, restore, discard, clear: discard };
}
