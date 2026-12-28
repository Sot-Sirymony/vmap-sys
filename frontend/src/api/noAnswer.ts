import { tr } from '../i18n/translate';

/** V118 (FR-118-15, FR-118-16): how long a request may stay without an answer. */
export const ANSWER_WITHIN_MS = 30_000;

/**
 * V118 (FR-118-08): no answer of VMS arrived. `offline`: the request failed on the way. `slow`: there was no answer in
 * time, so a save may still be done. The message is already the sentence to show, in the language of the page. It stays
 * a TypeError, as the browser's own error is, for the places that ask for that.
 */
export class NoAnswerError extends TypeError {
  readonly kind: 'offline' | 'slow';

  constructor(kind: 'offline' | 'slow', message: string) {
    super(message);
    this.name = 'NoAnswerError';
    this.kind = kind;
  }
}

export function notReached() {
  return new NoAnswerError('offline', tr('VMS could not be reached. Check your internet connection and try again.'));
}

/** FR-118-15: what to say after 30 seconds. Only a create with a save number may promise that trying again is safe. */
export function noAnswerInTime(method: string, savedOnce: boolean) {
  if (method === 'GET') return new NoAnswerError('slow', tr('This is taking long.'));
  return new NoAnswerError('slow', savedOnce ? tr('No answer yet. Trying again is safe: it is saved only once.') : tr('No answer yet.'));
}

/** True for the sentences of a save that may still be done, so that nobody adds "Not saved" to them (BR-118-1). */
export function mayBeSaved(message: string | undefined) {
  return message === tr('No answer yet.') || message === tr('No answer yet. Trying again is safe: it is saved only once.');
}

/** FR-118-11: something else than VMS answered, such as the web page of a gateway. */
export const NOT_READY = 'VMS is not ready. Wait a minute and try again.';

/** A page stopped its own request (AbortController). That is no failure to tell about. */
export function wasStopped(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

/** Work with its own progress or its own limit (FR-118-16), and the renewal of the session, whose late answer must not be lost. */
const LONG_WORK = new RegExp([
  '^/(v1/)?(ai|admin/ai|assistant|excel|reports|connector|account/export|account-files|account/reminders/test|auth/refresh)(/|\\?|$)',
  '/(ai-summary|suggestions|draft|follow-up-draft|feedback-draft|commentary-draft|batches)(/|\\?|$)',
  '\\.pdf(\\?|$)',
].join('|'));

export function hasOwnLimit(path: string) {
  return LONG_WORK.test(path);
}

/** One limit for a whole request: sending it, renewing the session, and reading the answer. */
export function timeLimit(ms: number, tooLate: () => Error) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(tooLate()), ms);
  });
  // The limit may pass while nobody waits for it.
  late.catch(() => undefined);
  return {
    within: <T>(work: Promise<T>) => Promise.race([work, late]),
    end: () => clearTimeout(timer),
  };
}
