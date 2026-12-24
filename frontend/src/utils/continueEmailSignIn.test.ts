import { describe, expect, it, vi } from 'vitest';
import type { EmailFirstQuestion } from '../types/emailSignIn';
import { continueEmailSignIn } from './continueEmailSignIn';

/** V93 (FR-93-35): the owner's question comes before the session. */
describe('continueEmailSignIn', () => {
  it('opens the question page for a first email sign-in, and otherwise continues as after a password', () => {
    const navigate = vi.fn();
    const setSession = vi.fn();
    const question = { status: 'EMAIL_FIRST_QUESTION', questionToken: 'q' } as EmailFirstQuestion;
    continueEmailSignIn(question, { remember: true, from: '/', navigate, setSession });
    expect(navigate).toHaveBeenCalledWith('/sign-in/email/first', { replace: true, state: { question } });

    const session = { token: 't' } as never;
    continueEmailSignIn(session, { remember: true, from: '/tasks', navigate, setSession });
    expect(setSession).toHaveBeenCalledWith(session, true);
    expect(navigate).toHaveBeenLastCalledWith('/tasks', { replace: true });
  });
});
