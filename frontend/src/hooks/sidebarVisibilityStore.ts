/**
 * V126 (BRD V126.0.0): whether the sidebar is hidden on computer screens. The
 * account holds the truth (BR-126-1): every session answer carries it. A copy in
 * the browser, one for each account (FR-126-13), stops a jump while a page loads.
 */
let current: { userId: number; hidden: boolean } | null = null;
/** The account whose button was pressed on this page: a later renewal leaves its choice alone (FR-126-14). */
let pressedBy: number | null = null;
const listeners = new Set<() => void>();

const cacheKey = (userId: number) => `vms.sidebar.hidden.${userId}`;

function publish(userId: number, hidden: boolean) {
  current = { userId, hidden };
  try {
    localStorage.setItem(cacheKey(userId), String(hidden));
  } catch {
    // Without storage the account still holds the choice.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeSidebarHidden(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isSidebarHidden(userId: number | undefined): boolean {
  if (userId === undefined) return false;
  if (current?.userId === userId) return current.hidden;
  try {
    return localStorage.getItem(cacheKey(userId)) === 'true';
  } catch {
    return false;
  }
}

/** What a sign-in or a session renewal said (FR-126-12). An older server says nothing. */
export function receiveSidebarHidden(userId: number, hidden: boolean | undefined, signIn = false) {
  if (signIn) pressedBy = null;
  if (hidden === undefined || pressedBy === userId) return;
  publish(userId, hidden);
}

export function chooseSidebarHidden(userId: number, hidden: boolean) {
  pressedBy = userId;
  publish(userId, hidden);
}

/** At sign-out, and between tests. The copy kept for each account stays. */
export function resetSidebarVisibility() {
  current = null;
  pressedBy = null;
}
