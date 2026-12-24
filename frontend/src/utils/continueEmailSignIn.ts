import type { NavigateFunction } from 'react-router';
import type { AuthResponse } from '../types/auth';
import { isEmailFirstQuestion, type EmailSignInAnswer } from '../types/emailSignIn';
import { continueSignIn } from './continueSignIn';

/**
 * V93: after a right link or code. The owner's question (FR-93-35) comes first
 * when the address was never proven; otherwise the same as after a password.
 */
export function continueEmailSignIn(
  answer: EmailSignInAnswer,
  options: { remember: boolean; from: string; navigate: NavigateFunction; setSession: (response: AuthResponse, remember?: boolean) => void },
) {
  if (isEmailFirstQuestion(answer)) {
    options.navigate('/sign-in/email/first', { replace: true, state: { question: answer } });
    return;
  }
  continueSignIn(answer, options);
}
