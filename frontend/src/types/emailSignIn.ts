import type { SignInAnswer } from './auth';

/**
 * V93 (FR-93-35): the first email sign-in of an account whose address was never
 * proven. No session yet; the owner answers first.
 */
export interface EmailFirstQuestion {
  status: 'EMAIL_FIRST_QUESTION';
  questionToken: string;
  /** The account's address, masked. */
  email: string;
  expiresAt: string;
  rememberMe: boolean;
  returnPath: string;
}

/** What a link, a code or the answer brings back. */
export type EmailSignInAnswer = SignInAnswer | EmailFirstQuestion;

export function isEmailFirstQuestion(answer: EmailSignInAnswer): answer is EmailFirstQuestion {
  return (answer as EmailFirstQuestion).status === 'EMAIL_FIRST_QUESTION';
}

export interface EmailFirstAnswer {
  questionToken: string;
  keepPassword: boolean;
  newPassword?: string;
  deviceToken?: string;
}

/** V93 (FR-93-21): the same answer for every address. */
export interface EmailSignInStart {
  message: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
}

/** V93 (FR-93-25, FR-93-28, FR-93-29): what the link page shows before Sign in is pressed. */
export interface EmailSignInLinkCheck {
  email: string;
  sameBrowser: boolean;
  rememberMe: boolean;
  returnPath: string;
}
