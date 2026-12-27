/**
 * V117: the little this tab remembers about finding one's way: that Start on Today was looked at (FR-117-02) and the
 * last pages for Search (FR-117-12). Only in sessionStorage, and gone with the session.
 */
const START_CHECKED = 'vms.today.startChecked';

/** The address was asked for by name, such as /dashboard, so the Dashboard opens (BR-117-1). */
export const ASKED_FOR_DASHBOARD = { askedForDashboard: true };

function read(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Private mode: nothing is remembered, which is harmless.
  }
}

/** Whether Start on Today was looked at since this person signed in or opened VMS in this tab. */
export function startWasChecked(userId: number | null | undefined): boolean {
  return read(START_CHECKED) === String(userId ?? '');
}

export function markStartChecked(userId: number | null | undefined) {
  write(START_CHECKED, String(userId ?? ''));
}

/** At sign-in and at the end of a session. */
export function forgetTabMemory() {
  try {
    window.sessionStorage.removeItem(START_CHECKED);
  } catch {
    // Nothing was kept.
  }
}
