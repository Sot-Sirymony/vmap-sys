/**
 * V72 (FR-72-03): the "Allow Claude?" request key, kept for this tab while the
 * user signs in. Session storage only: it ends with the tab, and it is no
 * secret on its own (the request also needs the signed-in user to allow it).
 */
const KEY = 'vms.connectRequest';
const PATTERN = /^[A-Za-z0-9_-]{20,100}$/;

export function rememberConnectRequest(pathname: string, search: string) {
  if (pathname !== '/connect') return;
  const request = new URLSearchParams(search).get('request');
  if (request && PATTERN.test(request)) {
    try {
      sessionStorage.setItem(KEY, request);
    } catch {
      // Storage may be off; the user can start again from Claude.
    }
  }
}

/** The request from the address, or the one kept before sign-in. */
export function pendingConnectRequest(search: string): string | null {
  const fromAddress = new URLSearchParams(search).get('request');
  if (fromAddress && PATTERN.test(fromAddress)) return fromAddress;
  try {
    const kept = sessionStorage.getItem(KEY);
    return kept && PATTERN.test(kept) ? kept : null;
  } catch {
    return null;
  }
}

/** V114 (FR-114-28): where every sign-in leads while a question from Claude waits in this tab. */
export function waitingConnectPath(): string | null {
  const key = pendingConnectRequest('');
  return key && `/connect?request=${key}`;
}

/** V114 (FR-114-30): after an answer, when it is too old, and when the person signs out. */
export function forgetConnectRequest() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to forget.
  }
}
