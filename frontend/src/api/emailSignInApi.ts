import { apiClient } from './apiClient';
import type { SignInAnswer } from '../types/auth';
import type { EmailFirstAnswer, EmailSignInAnswer, EmailSignInLinkCheck, EmailSignInStart } from '../types/emailSignIn';

/** V93 (FR-93-35 to FR-93-37): the owner's answer about the password, then the session or the second step. */
export function answerFirstQuestion(answer: EmailFirstAnswer) {
  return apiClient<SignInAnswer>('/auth/email/first-answer', {
    method: 'POST',
    body: JSON.stringify(answer),
  });
}

/** V93 (FR-93-21): "Email me a sign-in link". */
export function requestEmailSignIn(request: { email: string; rememberMe: boolean; returnPath: string; browserId: string; language?: string }) {
  return apiClient<EmailSignInStart>('/auth/email/request', { method: 'POST', body: JSON.stringify(request) });
}

/** V93 (FR-93-22, FR-93-27): the 8-digit code, from the browser that asked. */
export function signInWithEmailCode(request: { email: string; code: string; browserId: string; deviceToken?: string }) {
  return apiClient<EmailSignInAnswer>('/auth/email/code', { method: 'POST', body: JSON.stringify(request) });
}

/** V93 (FR-93-25): looks at a link without using it. */
export function checkEmailSignInLink(link: string, browserId: string) {
  return apiClient<EmailSignInLinkCheck>('/auth/email/link/check', { method: 'POST', body: JSON.stringify({ link, browserId }) });
}

/** V93 (FR-93-26, FR-93-28): Sign in, pressed on the link page. */
export function signInWithEmailLink(request: { link: string; browserId: string; rememberMe: boolean; deviceToken?: string }) {
  return apiClient<EmailSignInAnswer>('/auth/email/link', { method: 'POST', body: JSON.stringify(request) });
}
