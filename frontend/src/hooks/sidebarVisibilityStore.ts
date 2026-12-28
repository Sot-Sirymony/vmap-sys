/**
 * V126.1 (BRD V126.1.0): whether the sidebar shows as icons only on computer screens ("hidden"). The
 * account holds the truth (BR-126-1): every session answer carries it. A copy in
 * the browser, one for each account (FR-126-13), stops a jump while a page loads.
 */
let current: { userId: number; hidden: boolean } | null = null;
/** The account whose button was pressed on this page: a later renewal leaves its choice alone (FR-126-14). */
let pressedBy: number | null = null;
const listeners = new Set<() => void>();

const cacheKey = (userId: number) => `vms.sidebar.icons.${userId}`;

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

/** Undefined while the account has never chosen: the screen's width decides then. */
export function isSidebarHidden(userId: number | undefined): boolean | undefined {
  if (userId === undefined) return undefined;
  if (current?.userId === userId) return current.hidden;
  try {
    const copy = localStorage.getItem(cacheKey(userId));
    return copy === null ? undefined : copy === 'true';
  } catch {
    return undefined;
  }
}

/** What a sign-in or a session renewal said (FR-126-12). Nothing is said while nothing was chosen. */
export function receiveSidebarHidden(userId: number, hidden: boolean | null | undefined, signIn = false) {
  if (signIn) pressedBy = null;
  if (hidden === undefined || hidden === null || pressedBy === userId) return;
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
