import { ApiError } from '../api/apiClient';
import { NoAnswerError } from '../api/noAnswer';
import { currentLanguage, hasTextFor, tr } from '../i18n/translate';

/** What went wrong, kept as it came, so that it is shown in the language the page has now. */
export type Problem = { error: unknown; fallback: string } | string;

export const NOT_REACHED = 'Vision Map cannot be reached. Check your connection and try again.';

/** True when no answer of VMS arrived: no connection, or something between the browser and VMS answered in its place. */
export function isNotReached(error: unknown): boolean {
  if (!(error instanceof ApiError)) return error instanceof TypeError;
  return error.bare && [502, 503, 504].includes(error.status);
}

/** The words of VMS in it. Everything else speaks the words of the browser, or of a program; nobody is helped by those. */
function ownMessage(error: unknown): string | null {
  if (error instanceof ApiError) return error.bare ? null : error.serverMessage;
  return error instanceof Error && error.name === 'Error' ? error.message : null;
}

/**
 * V114 (FR-114-10): one way to show a problem on the pages before sign-in and on Allow Claude. `fallback` is the
 * sentence for the action that failed. `original` is the English message, shown below it when there is no Khmer for it.
 */
export function problemText(problem: Problem): { text: string; original?: string } {
  if (typeof problem === 'string') return { text: tr(problem) };
  const { error, fallback } = problem;
  // V118 (FR-118-15): the connection works, only the answer is late.
  if (error instanceof NoAnswerError && error.kind === 'slow') return { text: error.message };
  if (isNotReached(error)) return { text: tr(NOT_REACHED) };
  const message = ownMessage(error);
  if (!message) return { text: tr(fallback) };
  const known = hasTextFor(currentLanguage(), message);
  const shown = known ? tr(message) : tr(fallback);
  const text = error instanceof ApiError && error.status >= 500 && error.reference
    ? tr('{message} (Reference: {reference})', { message: shown, reference: error.reference }) : shown;
  return known ? { text } : { text, original: message };
}
