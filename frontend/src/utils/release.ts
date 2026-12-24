import { hasUnsavedWork } from './unsavedWork';

/**
 * V100 (FR-100-08 to FR-100-11): which build this tab runs, whether a newer
 * one is out, and the only two ways VMS reloads. The build writes the same
 * name into index.html and into /version.json (see vite.config.ts).
 */
export type ReleaseAnswer = 'same' | 'newer' | 'unreachable' | 'unknown';

const VERSION_FILE = '/version.json';
const ANSWER_WITHIN_MS = 5000;
/** "Used again after a while": the least time between two checks. */
export const CHECK_EVERY_MS = 5 * 60_000;
const RELOADED_KEY = 'vms.reloadedFor';

/** Swapped in tests: a test page cannot reload. */
export const browser = { reload: () => window.location.reload() };

let waiting: string | null = null;
let checkedAt = Date.now();
let reloading = false;

/** The build of the open page; null in development and in tests, where there are no releases. */
export function runningBuild(): string | null {
  return document.querySelector('meta[name="vms-build"]')?.getAttribute('content') || null;
}

/** The newer build that is known to be out, or null. */
export function waitingBuild() {
  return waiting;
}

/** Asks the site, never the browser's own copy, which build is out. Sends nothing about the person or the plan. */
export async function askRelease(): Promise<ReleaseAnswer> {
  checkedAt = Date.now();
  let response: Response;
  try {
    response = await fetch(VERSION_FILE, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(ANSWER_WITHIN_MS) });
  } catch {
    return 'unreachable';
  }
  try {
    const { build } = (await response.json()) as { build?: unknown };
    const running = runningBuild();
    if (!response.ok || typeof build !== 'string' || !running) return 'unknown';
    waiting = build === running ? null : build;
    return waiting ? 'newer' : 'same';
  } catch {
    return 'unknown';
  }
}

/** The small check when the tab is used again after a while (FR-100-08). */
export async function askReleaseIfDue() {
  if (Date.now() - checkedAt >= CHECK_EVERY_MS) {
    await askRelease();
  }
}

function reloadedFor(): string[] | null {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(RELOADED_KEY) ?? '[]');
    return Array.isArray(kept) ? kept.filter((key) => typeof key === 'string') : [];
  } catch {
    return null;
  }
}

/** One name for every record of a page: /goals/12 and /goals/13 are the same page, and a link's token is left out. */
export function routeOf(pathname: string) {
  return pathname.split('/').map((part) => {
    if (/^\d+$/.test(part)) return ':id';
    return part.length > 24 ? ':token' : part;
  }).join('/');
}

/**
 * FR-100-11: true once for these keys in this tab, and never again. The keys
 * are written down first; when they cannot be kept (a private window), the
 * answer is no, because a second reload could then not be prevented.
 */
function claimOnce(keys: string[]) {
  const done = reloadedFor();
  if (!done || keys.some((key) => done.includes(key))) return false;
  try {
    sessionStorage.setItem(RELOADED_KEY, JSON.stringify([...done, ...keys]));
  } catch {
    return false;
  }
  return keys.every((key) => reloadedFor()?.includes(key));
}

const pageKey = (pathname: string) => `page ${runningBuild()} ${routeOf(pathname)}`;

function reload() {
  reloading = true;
  browser.reload();
}

/** Reloads because a page's file could not be loaded. False when that was tried before, or text would be lost. */
export function reloadForPage(pathname: string): boolean {
  if (reloading) return true;
  if (hasUnsavedWork() || !claimOnce([pageKey(pathname)])) return false;
  reload();
  return true;
}

/** Reloads into the newer build after a change of page (FR-100-09). Once for each build and for each page. */
export function reloadForNewBuild(pathname: string): boolean {
  if (reloading) return true;
  if (!waiting || hasUnsavedWork() || !claimOnce([`build ${waiting}`, pageKey(pathname)])) return false;
  reload();
  return true;
}

/** The person pressed Update, Reload or Try again: always done, there is no limit on their own presses. */
export function reloadNow() {
  reload();
}

/** For tests: a new tab. */
export function resetRelease(sinceLastCheck = 0) {
  waiting = null;
  reloading = false;
  checkedAt = Date.now() - sinceLastCheck;
}
