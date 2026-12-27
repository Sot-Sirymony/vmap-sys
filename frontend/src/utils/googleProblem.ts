import { ApiError } from '../api/apiClient';
import type { SignInWay } from './signInWay';
import { isNotReached, NOT_REACHED } from './problem';

export type GoogleProblem = 'cancelled' | 'expired' | 'google' | 'verification' | 'google-off' | 'unavailable' | 'too-many' | 'blocked' | 'not-reached';

type Way = 'google' | 'others' | 'sign-in';

/** FR-114-23: one text for each cause, and only the ways that can work. The first way is the solid button. */
export const GOOGLE_PROBLEMS: Record<GoogleProblem, { text: string; ways: Way[] }> = {
  cancelled: { text: 'You cancelled the Google sign-in.', ways: ['google', 'others'] },
  expired: { text: 'The sign-in took too long or was already used. Please try again.', ways: ['google', 'others'] },
  google: { text: 'Google did not answer in time. Please try again.', ways: ['google', 'others'] },
  verification: { text: 'We could not confirm your Google account. Please try again.', ways: ['google', 'others'] },
  'not-reached': { text: NOT_REACHED, ways: ['google', 'others'] },
  // V24 (SA-FR-12): an Admin turned Google sign-in off.
  'google-off': { text: 'Google sign-in is turned off.', ways: ['others'] },
  unavailable: { text: 'Google sign-in is not available for this account.', ways: ['others'] },
  'too-many': { text: 'Too many Google sign-in attempts from this network. Wait 15 minutes, or use another way to sign in.', ways: ['others'] },
  // V23 (UM-FR-32): Google proved the address, so the person is told plainly.
  blocked: { text: 'This account is blocked. Contact your program admin.', ways: ['sign-in'] },
};

export const UNKNOWN_GOOGLE_PROBLEM = {
  text: 'There was a problem with Google sign-in. Try again, or use another way to sign in.', ways: ['google', 'others'] as Way[],
};

export type GoogleErrorState = Partial<SignInWay> & { reason?: string };

export function googleProblem(reason: string | undefined) {
  return reason && Object.hasOwn(GOOGLE_PROBLEMS, reason) ? GOOGLE_PROBLEMS[reason as GoogleProblem] : UNKNOWN_GOOGLE_PROBLEM;
}

/** The cause behind an answer of VMS before or after Google. */
export function googleReason(error: unknown): GoogleProblem | undefined {
  if (isNotReached(error)) return 'not-reached';
  if (!(error instanceof ApiError)) return undefined;
  if (error.status === 429) return 'too-many';
  if (error.status === 503) return 'unavailable';
  if (error.status === 403) return error.serverMessage.startsWith('This account is blocked') ? 'blocked' : 'google-off';
  return error.status === 400 ? 'expired' : undefined;
}
