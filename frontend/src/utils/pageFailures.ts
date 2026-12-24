import { recordClientError } from '../api/clientErrorApi';
import { APP_VERSION } from '../config/appMeta';
import type { ClientErrorLogRequest } from '../types/vision';
import { routeOf } from './release';

/** V100 (FR-100-07): where a failure happened, as the page name in the error log for Admins. */
export type FailurePlace = 'page-load' | 'page-draw' | 'part-draw' | 'app-draw';

const MAX_WAITING = 20;
let token: string | null = null;
let waiting: ClientErrorLogRequest[] = [];

/** The error's kind and place in our own code. Never its message: that can hold text from the plan (NFR-100-05). */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return 'Not an Error';
  const places = [...(error.stack ?? '').matchAll(/([\w.-]+\.[jt]sx?)(?:\?[^:\s)]*)?:(\d+):(\d+)/g)]
    .slice(0, 5)
    .map(([, file, line, column]) => `${file}:${line}:${column}`);
  return [error.name.replace(/[^\w]/g, '').slice(0, 40), ...places].join(' ');
}

/** Short enough to read out to support. */
export function newReference() {
  return crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(7, '0');
}

async function send(entry: ClientErrorLogRequest) {
  try {
    // A refused entry is dropped: sending it again would be refused again.
    if (token) await recordClientError(token, entry);
  } catch {
    waiting = [...waiting, entry].slice(-MAX_WAITING);
  }
}

/** Sends what could not be sent before, for example while the connection was gone. */
export async function sendWaitingFailures() {
  const entries = waiting;
  waiting = [];
  await Promise.all(entries.map(send));
}

/** Who is signed in; the log only takes entries of signed-in people. */
export function setFailureLogToken(next: string | null) {
  token = next;
  if (!next) waiting = [];
}

/** Writes one failure to the error log for Admins. Never throws. */
export async function recordFailure(place: FailurePlace, error: unknown, reference: string) {
  await send({
    page: place,
    method: 'GET',
    path: routeOf(window.location.pathname).slice(0, 300),
    status: 0,
    message: describeError(error),
    reference,
    appVersion: APP_VERSION,
  });
}
