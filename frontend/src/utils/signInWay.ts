/**
 * V114 (FR-114-24): what travels from one sign-in page to the next: the page the person wanted, "Remember me on this
 * device", and the address they typed. Never a password, a code or a link.
 */
export type SignInWay = { from: string; remember: boolean; email?: string };

const KEY = 'vms.signInWay';

/**
 * NFR-114-04: only an address inside the app; anything else opens the start page. The rule of the server
 * (OAuthValues.safeReturnPath): a browser drops tabs and line ends and reads "\\" as "/", so neither may stand in it.
 */
export function inAppPath(path: unknown): string {
  const inside = typeof path === 'string' && path.startsWith('/') && !path.startsWith('//')
    && [...path].every((letter) => letter > ' ' && letter !== '\\' && letter !== '\u007f');
  return inside ? path : '/';
}

/** Reads the state a sign-in page was opened with. A page that needs sign-in sends its location, the other pages a path. */
export function readSignInWay(state: unknown): SignInWay {
  const { from, remember, email } = (state ?? {}) as { from?: unknown; remember?: unknown; email?: unknown };
  const place = from as { pathname?: string; search?: string } | string | undefined;
  return {
    // V87 (FR-87-16): with its query, so a reminder's link still opens the right window after signing in.
    from: inAppPath(typeof place === 'object' && place ? `${place.pathname ?? '/'}${place.search ?? ''}` : place),
    remember: remember !== false,
    ...(typeof email === 'string' && email ? { email } : {}),
  };
}

/** Kept for this tab while the browser is at Google, which gives nothing back when the person cancels there. */
export function keepSignInWay({ from, remember }: SignInWay) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ from, remember }));
  } catch {
    // Storage may be off; the start page opens afterwards.
  }
}

/** Used once. */
export function takeSignInWay(): SignInWay {
  try {
    const kept = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return readSignInWay(kept ? JSON.parse(kept) : null);
  } catch {
    return readSignInWay(null);
  }
}
