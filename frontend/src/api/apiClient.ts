import { tr } from '../i18n/translate';
import { whileWriting } from '../utils/unsavedWork';
import { trackSave } from '../utils/slowSaves';
import { ANSWER_WITHIN_MS, hasOwnLimit, NoAnswerError, noAnswerInTime, NOT_READY, notReached, timeLimit, wasStopped } from './noAnswer';
import { dropPageStart, fromPageStart } from './pageStart';
import { answered, notAnswered } from './reach';
import { tellAlreadySaved } from './saveNumber';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api';

type RequestOptions = RequestInit & {
  token?: string | null;
};

/**
 * V33 (D-33-13): an RFC 9457 problem (application/problem+json). `detail` is the
 * message to show; `message`, `error` and `path` are the older names the server
 * still sends during API version 1.
 */
type ApiErrorResponse = {
  detail?: string;
  title?: string;
  message?: string;
  error?: string;
  // V10 (SEC-10-02): matches the server log line for this error.
  reference?: string;
  // V20: what happened, for a page that acts on it (for example STEP_UP_REQUIRED).
  code?: string;
  triesLeft?: number;
  action?: string;
  // V46 (FR-46-03): the open Streamline review that stopped a new one from starting.
  openReviewId?: number;
  // V94 (FR-94-19): the fields that failed validation.
  errors?: unknown;
};

/** V94 (FR-94-20): one field the server refused, with the broken rule and its limits when it sent them. */
export type FieldError = { field: string; message: string; rule?: string; min?: number; max?: number };

/** V94 (FR-94-19): what else the server said about a refusal. */
type ErrorDetails = { fieldErrors?: FieldError[]; reference?: string; serverMessage?: string; bare?: boolean };

/** A request the server refused. `status` lets callers tell 401, 409 and the rest apart. */
export class ApiError extends Error {
  readonly status: number;
  /** V20: the server's code for what happened, such as STEP_UP_REQUIRED. */
  readonly code?: string;
  /** V20: tries left after a wrong "Verify it's you" code. */
  readonly triesLeft?: number;
  /** V20: on STEP_UP_REQUIRED, which code the server wants. */
  readonly action?: string;
  /** V46 (FR-46-03): the open Streamline review that stopped a new one from starting. */
  readonly openReviewId?: number;
  /** V94 (FR-94-19): the fields the server refused; empty when it named none. */
  readonly fieldErrors: FieldError[];
  /** V94 (FR-94-19): matches the server log line for this error. */
  readonly reference?: string;
  /** V114 (FR-114-10): the message as the server wrote it, in English, without the reference. */
  readonly serverMessage: string;
  /** V114 (FR-114-10): the answer carried no message of VMS, for example a gateway's own page. */
  readonly bare: boolean;

  constructor(message: string, status: number, code?: string, triesLeft?: number, action?: string, openReviewId?: number, details: ErrorDetails = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.triesLeft = triesLeft;
    this.action = action;
    this.openReviewId = openReviewId;
    this.fieldErrors = details.fieldErrors ?? [];
    this.reference = details.reference;
    this.serverMessage = details.serverMessage ?? message;
    this.bare = details.bare ?? false;
  }
}

/** V21 (TF-FR-34): the code, and the window event the app listens for. */
export const TWO_FACTOR_SETUP_REQUIRED = 'TWO_FACTOR_SETUP_REQUIRED';

/** V92 (FR-92-34): the behaviour check asks this session to verify before anything else. */
export const BEHAVIOUR_CHECK_REQUIRED = 'BEHAVIOUR_CHECK_REQUIRED';

let behaviourWaiters: Array<(verified: boolean) => void> = [];

/**
 * V92 (FR-92-34): BehaviourGate calls this once the person verified (true) or
 * signed out (false). Calls the server held back are then sent again, so text
 * that was being saved is not lost.
 */
export function behaviourCheckSettled(verified: boolean) {
  const waiting = behaviourWaiters;
  behaviourWaiters = [];
  waiting.forEach((resolve) => resolve(verified));
}

/** V20: the ApiError for a refused file download, so pages can act on its code like any other request. */
export async function apiErrorFrom(response: Response): Promise<ApiError> {
  const { message, code, triesLeft, action, openReviewId, ...details } = await readError(response);
  return new ApiError(message, response.status, code, triesLeft, action, openReviewId, details);
}

/**
 * V10 (SEC-07-04): renews the access token after a 401. Given the token that
 * was refused, it resolves to a new one, or to null when the session has
 * ended. It throws when the server cannot be reached, so being offline never
 * signs anyone out. AuthProvider registers it.
 */
type TokenRefresher = (refusedToken: string) => Promise<string | null>;

let tokenRefresher: TokenRefresher | null = null;

/** Returns a function that removes the refresher again. */
export function setTokenRefresher(refresher: TokenRefresher) {
  tokenRefresher = refresher;
  return () => {
    if (tokenRefresher === refresher) {
      tokenRefresher = null;
    }
  };
}

/**
 * V120 (FR-120-14): pages keep the token they got at sign-in, so a renewal
 * loads nothing again. This gives the token to send in its place. It returns
 * any token of another session as it is. AuthProvider registers it.
 */
type TokenResolver = (held: string) => string;

let tokenResolver: TokenResolver = (held) => held;

/** Returns a function that removes the resolver again. */
export function setTokenResolver(resolver: TokenResolver) {
  tokenResolver = resolver;
  return () => {
    if (tokenResolver === resolver) {
      tokenResolver = (held) => held;
    }
  };
}

/**
 * After a 401 on a signed-in request: a fresh token to retry with, or null
 * when there is none (no refresher, the session ended, or the server could
 * not be reached).
 */
async function renewedToken(response: Response, token: string | null | undefined): Promise<string | null> {
  if (response.status !== 401 || !token || !tokenRefresher) {
    return null;
  }
  try {
    return await tokenRefresher(token);
  } catch {
    return null;
  }
}

/** V33: the server's address for the question whether it answers, whatever version the API address has. */
const HEALTH = `${API_BASE_URL.replace(/\/v\d+$/, '')}/health`;

/** Something between the browser and VMS answered in its place. */
function isGateway(status: number) {
  return status >= 502 && status <= 504;
}

/**
 * V118 (FR-118-08, FR-118-17): fetch, with the sentence of VMS in place of the browser's words when nothing arrived.
 * Every call to VMS goes through here, so it also knows when VMS is away.
 */
export async function reach(path: string, init: RequestInit): Promise<Response> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, init);
    if (!isGateway(response.status)) answered();
    return response;
  } catch (error) {
    if (wasStopped(error)) throw error;
    notAnswered(HEALTH);
    throw notReached();
  }
}

/**
 * fetch with the bearer token, renewing it once on a 401, for the few calls
 * that need the raw Response (downloads, the Dream Coach stream). The caller
 * still checks `response.ok` and calls reportSessionEnded with the token it
 * passed, which signs the user out if the retry was refused too.
 */
export async function authorizedFetch(path: string, init: RequestInit, token: string): Promise<Response> {
  const send = (bearer: string) => {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${bearer}`);
    return reach(path, { ...init, headers });
  };
  const current = tokenResolver(token);
  const response = await send(current);
  const retryToken = await renewedToken(response, current);
  return retryToken ? send(retryToken) : response;
}

/**
 * How long a GET stays reusable. The hierarchy pages each need several of the
 * same lists (areas, dreams, goals, steps, tasks) to label and filter their
 * rows, so moving between them refetched the same handful of endpoints every
 * time. This window is short enough that a change made in another tab or by
 * another device shows up on the next visit, and long enough to cover the
 * navigation that prompted it.
 *
 * It is deliberately far shorter than the backend's own ten-minute cache: this
 * one cannot be evicted by anything but its own TTL, so it errs small.
 */
const GET_CACHE_TTL_MS = 30_000;

type CacheEntry = { expiresAt: number; payload: unknown };

const responseCache = new Map<string, CacheEntry>();
/** Identical GETs issued before the first one answers share its promise. */
const inFlightGets = new Map<string, Promise<unknown>>();

/**
 * Forget everything cached. Called on any write, and on sign-in and sign-out —
 * the cache key includes the token, but clearing on a session change means a
 * signed-out user's data cannot outlive their session in memory either.
 */
export function clearApiCache() {
  responseCache.clear();
  inFlightGets.clear();
  dropPageStart();
}

/** Scoped by token as well as path, so one account can never read another's entry. */
function cacheKey(path: string, token: string | null | undefined) {
  return `${token ?? 'anonymous'} ${path}`;
}

/** V107 (FR-107-32): told after every write, so that a part of the page can look again at what it shows. */
const WRITTEN = 'vms:written';

export function onWritten(listener: () => void) {
  window.addEventListener(WRITTEN, listener);
  return () => window.removeEventListener(WRITTEN, listener);
}

export async function apiClient<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();

  if (method === 'GET') {
    const key = cacheKey(path, options.token);
    const cached = responseCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.payload as T;
    }
    const alreadyRunning = inFlightGets.get(key);
    if (alreadyRunning) {
      return alreadyRunning as Promise<T>;
    }
    const own = () => sendRequest<T>(path, options);
    const request = (fromPageStart(path, options.token, authorizedFetch, own) ?? own())
      .then((payload) => {
        responseCache.set(key, { expiresAt: Date.now() + GET_CACHE_TTL_MS, payload });
        return payload;
      })
      .finally(() => {
        // Whether it resolved or threw, it is no longer in flight; a failure
        // must not leave a rejected promise behind for the next caller.
        inFlightGets.delete(key);
      });
    inFlightGets.set(key, request);
    return request;
  }

  try {
    // V100 (BR-100-2): VMS does not reload by itself while something is being saved.
    return await whileWriting(() => trackSave(path, sendRequest<T>(path, options)));
  } finally {
    // Anything that is not a GET may have changed what the GETs would return,
    // and a write that failed part-way may have changed some of it. Clearing
    // unconditionally is the cheap, safe choice: the cost of an unnecessary
    // clear is one refetch, the cost of a missed one is stale data on screen.
    clearApiCache();
    window.dispatchEvent(new Event(WRITTEN));
  }
}

/** A request that failed: status 0 when the server could not be reached. */
export type ApiFailure = {
  method: string;
  /** The API path as called, without API_BASE_URL. */
  path: string;
  status: number;
  message: string;
  reference?: string;
};

type ApiFailureListener = (failure: ApiFailure) => void;

const apiFailureListeners = new Set<ApiFailureListener>();

/**
 * Diagnostics: told about every failed apiClient request, so a page can record
 * the failures of its own calls (see useClientErrorLog). Returns a function
 * that stops listening. A listener that throws never breaks the request.
 */
export function onApiFailure(listener: ApiFailureListener) {
  apiFailureListeners.add(listener);
  return () => {
    apiFailureListeners.delete(listener);
  };
}

function reportFailure(failure: ApiFailure) {
  apiFailureListeners.forEach((listener) => {
    try {
      listener(failure);
    } catch {
      // A diagnostics listener must never change what the caller sees.
    }
  });
}

type SessionEndedListener = () => void;

const sessionEndedListeners = new Set<SessionEndedListener>();

/**
 * Called when the server says a signed-in request is no longer signed in: the
 * token expired or was revoked. AuthProvider listens and signs the user out,
 * so pages stop failing one request at a time and the login page opens.
 * Returns a function that stops listening.
 */
export function onSessionEnded(listener: SessionEndedListener) {
  sessionEndedListeners.add(listener);
  return () => {
    sessionEndedListeners.delete(listener);
  };
}

/**
 * For every call that carries a token, including the few that use fetch
 * directly (downloads, the Dream Coach stream). A 401 without a token is a
 * failed sign-in, not an ended session, so it is left alone.
 */
export function reportSessionEnded(response: Response, token: string | null | undefined) {
  if (response.status === 401 && token) {
    sessionEndedListeners.forEach((listener) => listener());
  }
}

async function sendRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const answer = await askOnce<T>(path, options);
  if (!('waitFor' in answer)) return answer.payload;
  // V92 (FR-92-34): wait for "Verify it's you", then send the same call once more. That wait has no limit.
  if (!await answer.waitFor) throw answer.refusal();
  const again = await askOnce<T>(path, options, true);
  if ('waitFor' in again) throw again.refusal();
  return again.payload;
}

type Answer<T> = { payload: T } | { waitFor: Promise<boolean>; refusal: () => ApiError };

/** V118 (FR-118-15, FR-118-16): one try, with an answer or an error of its own within 30 seconds. */
async function askOnce<T>(path: string, options: RequestOptions, behaviourRetried = false): Promise<Answer<T>> {
  const method = (options.method ?? 'GET').toUpperCase();
  if (hasOwnLimit(path)) return exchange<T>(path, options, behaviourRetried);

  const stop = method === 'GET' && !options.signal ? new AbortController() : null;
  const limit = timeLimit(ANSWER_WITHIN_MS, () => noAnswerInTime(method, new Headers(options.headers).has('Idempotency-Key')));
  const work = exchange<T>(path, stop ? { ...options, signal: stop.signal } : options, behaviourRetried);
  let late = false;
  // A save whose answer comes after all: what is on screen may be old now.
  work.then(() => {
    if (late && method !== 'GET') {
      clearApiCache();
      window.dispatchEvent(new Event(WRITTEN));
    }
  }, () => undefined);
  try {
    return await limit.within(work);
  } catch (error) {
    if (error instanceof NoAnswerError && error.kind === 'slow') {
      late = true;
      stop?.abort();
      notAnswered(HEALTH);
      reportFailure({ method, path, status: 0, message: error.message });
    }
    throw error;
  } finally {
    limit.end();
  }
}

async function exchange<T>(path: string, options: RequestOptions, behaviourRetried: boolean): Promise<Answer<T>> {
  const send = (token: string | null | undefined) => {
    const headers = new Headers(options.headers);
    if (!(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return reach(path, { ...options, headers });
  };

  const method = (options.method ?? 'GET').toUpperCase();
  const current = options.token ? tokenResolver(options.token) : options.token;
  let response: Response;
  let retryToken: string | null;
  try {
    response = await send(current);
    // V10 (SEC-07-04): the access token is short-lived. A 401 on a signed-in
    // request is first answered by renewing it and trying once more; only if
    // that fails too is the session over.
    retryToken = await renewedToken(response, current);
    if (retryToken) {
      response = await send(retryToken);
    }
  } catch (networkError) {
    if (!wasStopped(networkError)) {
      reportFailure({ method, path, status: 0, message: networkError instanceof Error ? networkError.message : String(networkError) });
    }
    throw networkError;
  }

  if (!response.ok) {
    reportSessionEnded(response, retryToken ?? current);
    const { message, code, triesLeft, action, openReviewId, ...details } = await readError(response);
    const refusal = () => {
      reportFailure({ method, path, status: response.status, message: details.raw ?? message, reference: details.reference });
      return new ApiError(message, response.status, code, triesLeft, action, openReviewId, details);
    };
    if (code === BEHAVIOUR_CHECK_REQUIRED && !behaviourRetried) {
      const waitFor = new Promise<boolean>((resolve) => { behaviourWaiters.push(resolve); });
      window.dispatchEvent(new Event(BEHAVIOUR_CHECK_REQUIRED));
      return { waitFor, refusal };
    }
    if (code === TWO_FACTOR_SETUP_REQUIRED) {
      // V21 (TF-FR-34): an admin or coach past their date; the app opens the setup page.
      window.dispatchEvent(new Event(TWO_FACTOR_SETUP_REQUIRED));
    }
    throw refusal();
  }

  if (response.status === 204) {
    return { payload: undefined as T };
  }

  const payload = await readPayload<T>(response, method, path);
  tellWhenChanged(response, path, payload);
  return { payload };
}

/** V118 (FR-118-06): this save was made before, and the form was changed since. */
function tellWhenChanged(response: Response, path: string, payload: unknown) {
  const at = response.headers?.get('Idempotency-Saved-At');
  if (at && response.headers.get('Idempotency-Changed') === 'true') {
    tellAlreadySaved({ path: path.replace(/\?.*$/, ''), id: (payload as { id: number }).id, at });
  }
}

/** V118 (FR-118-11): an answer that is not JSON is not from VMS, also when it says 200. */
async function readPayload<T>(response: Response, method: string, path: string): Promise<T> {
  let text = '';
  try {
    if (!(response instanceof Response)) return await (response as Response).json() as T;
    text = await response.text();
    return JSON.parse(text) as T;
  } catch (error) {
    if (wasStopped(error)) throw error;
    if (!(error instanceof SyntaxError)) throw notReached();
    reportFailure({ method, path, status: response.status, message: shortened(text) });
    throw new ApiError(tr(NOT_READY), response.status, undefined, undefined, undefined, undefined, { bare: true });
  }
}

/** V33 (D-33-9): the largest page the server sends; asking for more still gets this many. */
export const MAX_PAGE_SIZE = 200;

/** A safety stop: 50 pages of 200 is 10,000 items, far more than any one user has. */
const MAX_PAGES = 50;

const PAGES_KEY = 'vms.listPages';

function storedPages(): Record<string, unknown> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(PAGES_KEY) ?? '{}');
    return stored !== null && typeof stored === 'object' ? (stored as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** How many pages a list had when this browser last read it; 1 when that is not known. */
function pagesLastTime(path: string): number {
  const pages = storedPages()[path];
  return typeof pages === 'number' && pages >= 1 ? Math.min(Math.floor(pages), MAX_PAGES) : 1;
}

/** Only for lists of more than one page, so that few are kept. It says how long a list is and nothing of what is in it. */
function rememberPages(path: string, pages: number) {
  if (pages === pagesLastTime(path)) return;
  const { [path]: _before, ...others } = storedPages();
  try {
    localStorage.setItem(PAGES_KEY, JSON.stringify(pages > 1 ? { ...others, [path]: pages } : others));
  } catch {
    // Without storage the next pages are asked for after the first, as before.
  }
}

/**
 * V33 (D-33-9): every item of a paged list, for screens that need the whole list
 * (the task board, the timeline, pickers). It asks for the largest pages and
 * stops at the last one. `path` may already have a query string.
 */
export async function fetchAllPages<T>(path: string, token: string | null | undefined): Promise<T[]> {
  const separator = path.includes('?') ? '&' : '?';
  const read = (page: number) => apiClient<{ content: T[]; last: boolean; totalPages?: number }>(
    `${path}${separator}page=${page}&size=${MAX_PAGE_SIZE}`, { token });
  // A list of several pages is as long as last time most of the time, so its pages are asked for together with the first.
  const ahead = Array.from({ length: Math.max(0, pagesLastTime(path) - 1) }, (_, index) => read(index + 1));
  // A failure counts only when that page turns out to be needed, and is then thrown below.
  ahead.forEach((answer) => answer.catch(() => undefined));
  const first = await read(0);
  const items = [...first.content];
  // V130 (FR-130-14): the first answer says how many pages there are, so the rest are asked for side by side.
  const known = Math.min(first.totalPages ?? 0, MAX_PAGES);
  rememberPages(path, first.last || first.content.length === 0 ? 1 : known);
  if (first.last || first.content.length === 0) return items;
  const rest = await Promise.all(Array.from({ length: Math.max(0, known - 1) }, (_, index) => ahead[index] ?? read(index + 1)));
  let last = false;
  for (const result of rest) {
    items.push(...result.content);
    last = result.last || result.content.length === 0;
  }
  // Without a page count, or when the list grew meanwhile, the rest follows one by one.
  for (let page = Math.max(1, known); page < MAX_PAGES && !last; page++) {
    const result = await read(page);
    items.push(...result.content);
    last = result.last || result.content.length === 0;
  }
  return items;
}

/** V33: the text to show from an error body, whether it is a problem or the older shape. */
export function problemMessage(body: { detail?: string; message?: string; title?: string; error?: string } | null | undefined): string | undefined {
  if (!body) {
    return undefined;
  }
  return body.detail || body.message || body.title || body.error || undefined;
}

/** V94: the `errors` list of a refusal, without entries that name no field. */
function fieldErrorsOf(errors: unknown): FieldError[] {
  return Array.isArray(errors)
    ? errors.filter((entry): entry is FieldError => typeof entry?.field === 'string' && typeof entry?.message === 'string')
    : [];
}

/** V118 (FR-118-11): what a stranger answered, short enough for the list of problems. */
function shortened(text: string) {
  return text.trim().slice(0, 300);
}

/** The message to show, and the server's reference for this error when it sent one. */
async function readError(response: Response): Promise<ErrorDetails & {
  message: string; code?: string; triesLeft?: number; action?: string; openReviewId?: number;
  /** V118: the words that came in place of an answer of VMS, for support only. */
  raw?: string;
}> {
  let text: string;
  try {
    text = await response.text();
  } catch (error) {
    if (wasStopped(error)) throw error;
    throw notReached();
  }
  let error: ApiErrorResponse | null = null;
  try {
    error = JSON.parse(text) as ApiErrorResponse | null;
  } catch {
    // Not JSON, so not from VMS.
  }
  const message = typeof error === 'object' ? problemMessage(error) : undefined;
  if (!message) {
    if (isGateway(response.status)) notAnswered(HEALTH);
    return {
      message: tr(NOT_READY), bare: true, code: error?.code, raw: shortened(text) || `Request failed with status ${response.status}`,
    };
  }
  if (isGateway(response.status)) answered();
  // A server fault has nothing the user can fix, so give them the reference
  // to quote when they report it. Other errors keep their message as is, so
  // it can still be translated.
  return {
    message: response.status >= 500 && error?.reference ? tr('{message} (Reference: {reference})', { message: tr(message), reference: error.reference }) : message,
    serverMessage: message,
    bare: false,
    reference: error?.reference,
    code: error?.code,
    triesLeft: error?.triesLeft,
    action: error?.action,
    openReviewId: error?.openReviewId,
    fieldErrors: fieldErrorsOf(error?.errors),
  };
}
