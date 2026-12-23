import { apiClient } from './apiClient';
import type { SignInAnswer } from '../types/auth';
import type { EmailFirstAnswer } from '../types/emailSignIn';

/** V93 (FR-93-35 to FR-93-37): the owner's answer about the password, then the session or the second step. */
export function answerFirstQuestion(answer: EmailFirstAnswer) {
  return apiClient<SignInAnswer>('/auth/email/first-answer', {
    method: 'POST',
    body: JSON.stringify(answer),
  });
}

