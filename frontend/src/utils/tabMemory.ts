/**
 * V117: the little this tab remembers about finding one's way: that Start on Today was looked at (FR-117-02) and the
 * last pages for Search (FR-117-12). Only in sessionStorage, and gone with the session.
 */
const START_CHECKED = 'vms.today.startChecked';
const LAST_PAGES = 'vms.search.lastPages';
/** D-117-5: the last 5 are shown; one more is kept, as the open page itself is left out. */
const PAGES_KEPT = 6;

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

/** FR-117-12: the addresses of the last pages, the newest first. Never a record, a filter or a title. */
export function lastPages(): string[] {
  try {
    const kept = JSON.parse(read(LAST_PAGES) ?? '[]') as unknown;
    return Array.isArray(kept) ? kept.filter((page): page is string => typeof page === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberPage(page: string) {
  write(LAST_PAGES, JSON.stringify([page, ...lastPages().filter((one) => one !== page)].slice(0, PAGES_KEPT)));
}

/** At sign-in and at the end of a session. */
export function forgetTabMemory() {
  try {
    window.sessionStorage.removeItem(START_CHECKED);
    window.sessionStorage.removeItem(LAST_PAGES);
  } catch {
    // Nothing was kept.
  }
}
