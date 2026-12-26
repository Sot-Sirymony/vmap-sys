import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getSidebarChoices, saveSidebarChoices } from '../api/navApi';
import { NO_CHOICES, type SidebarChoices } from '../components/layout/nav-items';

/**
 * V77 (FR-77-12, D-77-4): the Customise sidebar choices, saved to the account.
 * One store shared by the sidebar, the rail, the phone drawer, the command
 * palette and the Customise dialog, so a change shows everywhere at once.
 * The default sidebar until the server answers, and if it never does.
 */
let choices: SidebarChoices = NO_CHOICES;
let loadedFor: string | null = null;
const listeners = new Set<() => void>();

function publish(next: SidebarChoices) {
  choices = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function clean(value: Partial<SidebarChoices> | null | undefined): SidebarChoices {
  return {
    hiddenGroups: value?.hiddenGroups ?? [],
    hiddenLinks: value?.hiddenLinks ?? [],
    pinned: value?.pinned ?? [],
    signalsOff: value?.signalsOff ?? [],
    knewOldOrder: value?.knewOldOrder ?? false,
  };
}

/** For tests: forget what was loaded. */
export function resetSidebarChoices() {
  choices = NO_CHOICES;
  loadedFor = null;
}

export function useSidebarChoices(token: string | null | undefined) {
  const value = useSyncExternalStore(subscribe, () => choices, () => choices);

  useEffect(() => {
    if (!token || loadedFor === token) return;
    loadedFor = token;
    Promise.resolve()
      .then(() => getSidebarChoices(token))
      .then((saved) => publish(clean(saved)))
      .catch(() => undefined);
  }, [token]);

  /** Shows the change at once; puts the earlier choices back if the save fails, and rethrows. */
  const save = useCallback(async (next: SidebarChoices) => {
    if (!token) return;
    const before = choices;
    publish({ ...next, knewOldOrder: before.knewOldOrder });
    try {
      publish(clean(await saveSidebarChoices(token, next)));
    } catch (error) {
      publish(before);
      throw error;
    }
  }, [token]);

  return { choices: value, save };
}
