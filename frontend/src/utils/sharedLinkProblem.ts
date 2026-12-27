import { ApiError } from '../api/apiClient';
import { tr } from '../i18n/translate';

export type SharedLinkProblem = { message: string; again: boolean };

/**
 * FR-108-28, FR-110-14, FR-110-15: what a reader without an account is told. Only the server can say that a link has
 * ended, and it says the same for a stopped, an ended and an unknown one.
 */
export function sharedLinkProblem(error: unknown, { gone, offline }: { gone: string; offline: string }): SharedLinkProblem {
  if (!(error instanceof ApiError)) return { message: offline, again: true };
  if (error.status === 404) return { message: gone, again: false };
  return error.status === 429 ? { message: tr('This link was opened too often in a short time. Wait a minute.'), again: true }
    : { message: tr('Something went wrong on our side. The link may still work.'), again: true };
}
