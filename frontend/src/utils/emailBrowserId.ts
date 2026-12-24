/**
 * V93 (FR-93-26, FR-93-27, FR-93-31): this browser's own random key for email
 * sign-in. The code works only in the browser that asked for it, the link keeps
 * "Keep me signed in" and the page only there, and a browser never seen before
 * gets the owner a short notice. Only its hash is stored on the server.
 */
const BROWSER_KEY = 'vms.emailSignInBrowser';

function newKey(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function emailBrowserId(): string {
  try {
    const saved = localStorage.getItem(BROWSER_KEY);
    if (saved && /^[A-Za-z0-9_-]{16,100}$/.test(saved)) return saved;
    const fresh = newKey();
    localStorage.setItem(BROWSER_KEY, fresh);
    return fresh;
  } catch {
    // Storage blocked: a key for this page only; the code still works in this tab.
    return newKey();
  }
}
