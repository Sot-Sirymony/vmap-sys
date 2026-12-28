import { useCallback, useEffect, useRef, useState } from 'react';
import { useSaveNumber } from './useSaveNumber';
import { toFailure, type FormFailure } from '../utils/formErrors';

/** FR-94-33: after this long without an answer the window can be closed again. */
export const SLOW_AFTER_MS = 30_000;

/**
 * V94 (FR-94-32, FR-94-33): while a request runs the window is `locked`: it
 * cannot be closed, so a save is never left with an unknown result. After 30
 * seconds it is `slow` instead: it can be closed, and says to check the list.
 */
export function useBusyLock(busy: boolean) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) {
      return undefined;
    }
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);
  return { locked: busy && !slow, slow: busy && slow };
}

/**
 * V94 (FR-94-01 to FR-94-03): one action started in a window. `run` sends it
 * once however often the button is pressed, and keeps the reason of a failure
 * for that window; `close` forgets it and runs its follow-up, such as
 * reloading a list whose record is gone. An answer that arrives after the
 * window was closed changes nothing here.
 */
export function useDialogAction(options: { keepsText?: boolean } = {}) {
  const { keepsText = true } = options;
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<FormFailure | null>(null);
  const { locked, slow } = useBusyLock(running);
  const session = useRef(0);
  const inFlight = useRef(false);
  // V118 (FR-118-01): the number of this window's save, for the create calls inside `run`.
  const saveNumber = useSaveNumber();

  // An answer after the window is gone must not close or change the next one.
  useEffect(() => () => {
    session.current += 1;
    inFlight.current = false;
  }, []);

  const reset = useCallback(() => {
    session.current += 1;
    inFlight.current = false;
    saveNumber.renew();
    setRunning(false);
    setFailure(null);
  }, [saveNumber]);

  /** Whether the action worked and its window is still the one it was started in. */
  const run = useCallback(async (action: () => unknown, fallback: string): Promise<boolean> => {
    if (inFlight.current) {
      return false;
    }
    const started = session.current;
    inFlight.current = true;
    setRunning(true);
    setFailure(null);
    try {
      await action();
      if (session.current === started) saveNumber.renew();
      return session.current === started;
    } catch (error) {
      // A closed "Verify it's you" is not a failure; the window just stays open.
      if (session.current === started && !(error instanceof Error && error.name === 'StepUpCancelled')) {
        setFailure(toFailure(error, fallback, { keepsText }));
      }
      return false;
    } finally {
      if (session.current === started) {
        inFlight.current = false;
        setRunning(false);
      }
    }
  }, [keepsText, saveNumber]);

  const close = useCallback(() => {
    failure?.onClose?.();
    reset();
  }, [failure, reset]);

  return { running, locked, slow, failure, setFailure, run, reset, close, saveNumber };
}

export type DialogAction = ReturnType<typeof useDialogAction>;
