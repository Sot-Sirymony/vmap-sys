import { useSyncExternalStore } from 'react';

/**
 * The "Work with my plan" switch: on, the Assistant uses its tools (the same as
 * the MCP server's); off, the message goes to the coach without tools. The
 * choice is kept on this device. It is on until the person turns it off.
 */
const KEY = 'vms.assistant.workWithPlan';
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setWorkWithPlan(on: boolean) {
  try {
    window.localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Storage is blocked: the choice lasts until the page reloads.
  }
  listeners.forEach((listener) => listener());
}

/** True while the switch is on. */
export function useWorkWithPlan(): boolean {
  return useSyncExternalStore(subscribe, read, () => true);
}
