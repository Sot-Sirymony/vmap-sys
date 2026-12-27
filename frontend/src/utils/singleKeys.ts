import { useSyncExternalStore } from 'react';

/** V116 (FR-116-27): kept on this device only. */
const STORAGE_KEY = 'vms.singleKeys';
const CHANGED = 'vms-single-keys';

/**
 * Whether one letter or sign alone is a shortcut. People who speak to their
 * computer can switch it off, because a spoken word can press several of them
 * (WCAG 2.1.4). Keys with Ctrl or Alt, and the arrow keys, go on working.
 */
export function singleKeysOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSingleKeys(on: boolean) {
  try {
    if (on) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, 'off');
  } catch {
    // Without storage the choice cannot be kept.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(changed: () => void) {
  window.addEventListener(CHANGED, changed);
  window.addEventListener('storage', changed);
  return () => {
    window.removeEventListener(CHANGED, changed);
    window.removeEventListener('storage', changed);
  };
}

export const useSingleKeys = () => useSyncExternalStore(subscribe, singleKeysOn);
