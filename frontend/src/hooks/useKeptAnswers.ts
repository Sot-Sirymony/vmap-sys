import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { draftKey, readDraft, removeDraft, writeDraft } from '../utils/sessionDrafts';

/**
 * V107 (FR-107-21, D-107-6): the answers of a check that is not finished, kept in this browser tab until the check is
 * saved, started again, or the person signs out. Found again, they wait for "Go on" (`paused`).
 */
export function useKeptAnswers<V extends number | string>(name: string, count: number, allowed: readonly V[]) {
  const { user } = useAuth();
  const key = draftKey(user?.id, `check:${name}`);
  const none = useMemo<(V | null)[]>(() => Array.from({ length: count }, () => null), [count]);
  const [answers, setAnswers] = useState(none);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const found = readDraft<unknown[]>(key);
    // Only answers this check can have: its statements may have changed since.
    const usable = Array.isArray(found) && found.length === count
      && found.every((answer) => answer === null || allowed.includes(answer as V)) && found.some((answer) => answer !== null);
    setAnswers(usable ? found as (V | null)[] : none);
    setPaused(usable);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, count]);

  function answer(index: number, value: V | null) {
    const next = answers.map((current, at) => (at === index ? value : current));
    setAnswers(next);
    if (next.some((item) => item !== null)) writeDraft(key, next);
    else removeDraft(key);
  }

  const forget = useCallback(() => {
    removeDraft(key);
    setAnswers(none);
    setPaused(false);
  }, [key, none]);

  const answered = answers.filter((item) => item !== null).length;
  return {
    answers, answered, paused, answer,
    missing: answers.flatMap((item, index) => (item === null ? [index] : [])),
    goOn: () => setPaused(false),
    /** The person left the check; what was answered waits. */
    pause: () => setPaused(answered > 0),
    /** After a save, and for "Start again". */
    forget,
  };
}

export type KeptAnswers = Pick<ReturnType<typeof useKeptAnswers>, 'answered' | 'missing' | 'goOn' | 'forget'>;
