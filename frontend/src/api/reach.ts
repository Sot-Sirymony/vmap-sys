import { useSyncExternalStore } from 'react';

/**
 * V118 (FR-118-17): whether VMS answers. Two requests in a row without an answer say it is away. Then this page asks
 * GET /health every 15 seconds, only while it is in view, until an answer comes. That question holds no name, token or
 * plan data (NFR-118-09).
 */
export const ASK_AGAIN_MS = 15_000;
/** How long "You are connected again." stays. */
export const BACK_SHOWN_MS = 4_000;
const UNANSWERED_IN_A_ROW = 2;
const ASK_ANSWER_WITHIN_MS = 10_000;

export type Reach = 'here' | 'away' | 'back';

let state: Reach = 'here';
let unanswered = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let address = '';
const listeners = new Set<() => void>();

function become(next: Reach) {
  state = next;
  clearTimeout(timer);
  if (next === 'away') {
    document.addEventListener('visibilitychange', askWhenSeen);
    askLater();
  } else {
    document.removeEventListener('visibilitychange', askWhenSeen);
    if (next === 'back') timer = setTimeout(() => become('here'), BACK_SHOWN_MS);
  }
  listeners.forEach((listener) => listener());
}

function askLater() {
  clearTimeout(timer);
  if (document.visibilityState !== 'hidden') timer = setTimeout(() => void ask(), ASK_AGAIN_MS);
}

/** Back in view: asked at once, because the person is waiting. Out of view: not asked. */
function askWhenSeen() {
  clearTimeout(timer);
  if (document.visibilityState !== 'hidden') void ask();
}

async function ask() {
  const stop = new AbortController();
  const limit = setTimeout(() => stop.abort(), ASK_ANSWER_WITHIN_MS);
  try {
    const response = await fetch(address, { cache: 'no-store', credentials: 'omit', signal: stop.signal });
    if (response.ok) {
      answered();
      return;
    }
  } catch {
    // Still away.
  } finally {
    clearTimeout(limit);
  }
  if (state === 'away') askLater();
}

/** VMS itself answered, also when it refused. */
export function answered() {
  unanswered = 0;
  if (state === 'away') become('back');
}

/** A request without an answer of VMS. */
export function notAnswered(healthAddress: string) {
  address = healthAddress;
  unanswered += 1;
  if (unanswered >= UNANSWERED_IN_A_ROW && state !== 'away') become('away');
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReach(): Reach {
  return useSyncExternalStore(subscribe, () => state);
}

/** For tests. */
export function resetReach() {
  unanswered = 0;
  if (state !== 'here') become('here');
}
