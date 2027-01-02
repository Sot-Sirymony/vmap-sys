import { ANSWER_WITHIN_MS } from './noAnswer';

/**
 * The menu, top bar and gates of every page ask seven small questions when VMS opens. The first of them asks
 * GET /page-start, which answers all seven, and the others wait for that answer. Each part is given out once; later
 * questions, and every part that did not come, go to their own address as before.
 */
const PARTS: Record<string, string> = {
  '/preferences/appearance': 'appearance',
  '/nav/preferences': 'sidebar',
  '/nav/attention': 'attention',
  '/growth/settings': 'growthSettings',
  '/ai/status': 'ai',
  '/account/two-factor': 'twoFactor',
  '/account/behaviour-check': 'behaviourCheck',
};

/** An answer older than this is not given out. */
const FRESH_MS = 30_000;

type Ask = (path: string, init: RequestInit, token: string) => Promise<Response>;

let on = false;
let start: { token: string; at: number; left: Set<string>; answer: Promise<Record<string, unknown> | null> } | null = null;

/** Called once by start.tsx, and by the tests of this file. */
export function askTogether(use: boolean) {
  on = use;
  start = null;
}

/** After a save the parts not given out yet may be old. */
export function dropPageStart() {
  start?.left.clear();
}

async function read(ask: Ask, token: string): Promise<Record<string, unknown> | null> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), ANSWER_WITHIN_MS);
  try {
    const response = await ask('/page-start', { signal: stop.signal }, token);
    return response.ok ? await response.json() as Record<string, unknown> : null;
  } catch {
    // The single questions follow and say what is wrong.
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The answer to `path` out of the shared one, or `own()`. Undefined when this question is not part of it. */
export function fromPageStart<T>(path: string, token: string | null | undefined, ask: Ask, own: () => Promise<T>): Promise<T> | undefined {
  const part = PARTS[path];
  if (!on || !token || !part) return undefined;
  if (start?.token !== token) {
    start = { token, at: Date.now(), left: new Set(Object.values(PARTS)), answer: read(ask, token) };
  }
  if (Date.now() - start.at > FRESH_MS || !start.left.delete(part)) return undefined;
  return start.answer.then((answer) => (answer?.[part] == null ? own() : answer[part] as T));
}
