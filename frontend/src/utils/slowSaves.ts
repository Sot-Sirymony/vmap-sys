import { useEffect, useState, useSyncExternalStore } from 'react';

/** V118 (FR-118-14): after this long without an answer a save says "Still saving…". */
export const STILL_SAVING_AFTER_MS = 5_000;

/** Whether `running` has lasted for five seconds. For the place beside a button or a control. */
export function useStillSaving(running: boolean) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!running) return undefined;
    let leave: (() => void) | undefined;
    const timer = setTimeout(() => {
      setSlow(true);
      leave = saysItself();
    }, STILL_SAVING_AFTER_MS - 10);
    return () => {
      clearTimeout(timer);
      leave?.();
      setSlow(false);
    };
  }, [running]);
  return running && slow;
}

/** Saves without an answer for five seconds, and the places that say so themselves. */
let slowSaves = 0;
let sayingItself = 0;
const listeners = new Set<() => void>();

function changed() {
  listeners.forEach((listener) => listener());
}

function saysItself() {
  sayingItself += 1;
  changed();
  return () => {
    sayingItself -= 1;
    changed();
  };
}

/** These are no saves of the person: diagnostics, signing in, and work that shows its own progress. */
const NOT_A_SAVE = /^\/(v1\/)?(client-errors|auth|ai|assistant|excel|reports|connector)(\/|\?|$)/;

/** Watches one write from the API client, so that any control without its own line gets the one of the page. */
export async function trackSave<T>(path: string, save: Promise<T>): Promise<T> {
  if (NOT_A_SAVE.test(path)) return save;
  let slow = false;
  const timer = setTimeout(() => {
    slow = true;
    slowSaves += 1;
    changed();
  }, STILL_SAVING_AFTER_MS);
  try {
    return await save;
  } finally {
    clearTimeout(timer);
    if (slow) {
      slowSaves -= 1;
      changed();
    }
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** True while a save is slow and nothing beside its control says so. */
export function useUnsaidSlowSave() {
  return useSyncExternalStore(subscribe, () => slowSaves > 0 && sayingItself === 0);
}
