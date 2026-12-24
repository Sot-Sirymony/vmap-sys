import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as emailSignInApi from '../api/emailSignInApi';
import { currentLocation, renderPage } from '../test/render';
import type { EmailFirstQuestion } from '../types/emailSignIn';
import { EmailFirstQuestionPage } from './EmailFirstQuestionPage';

vi.mock('../api/emailSignInApi');

const question: EmailFirstQuestion = {
  status: 'EMAIL_FIRST_QUESTION', questionToken: 'question-1', email: 'o****@e******.com',
  expiresAt: '2026-12-23T08:10:00Z', rememberMe: false, returnPath: '/dreams',
};
const session = { token: 'access', refreshToken: 'refresh', userId: 4, fullName: 'Owner', email: 'owner@example.com', role: 'USER' };

/** V93 phase 3 (FR-93-35 to FR-93-37): the owner's question after a first email sign-in. */
describe('EmailFirstQuestionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('reached directly, it sends the person to sign in', () => {
    renderPage(<EmailFirstQuestionPage />, { route: '/sign-in/email/first' });
    expect(screen.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/login');
  });

  it('Yes, keep it opens the account where the person was going, the way they asked', async () => {
    vi.mocked(emailSignInApi.answerFirstQuestion).mockResolvedValue(session as never);
    const { auth } = renderPage(<EmailFirstQuestionPage />, { route: '/sign-in/email/first', state: { question } });
    expect(screen.getByRole('heading', { name: 'Did you create the password of this account?' })).toBeInTheDocument();
    expect(screen.getByText(/o\*\*\*\*@e\*\*\*\*\*\*\.com/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /later/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, keep it' }));
    await waitFor(() => expect(auth.setSession).toHaveBeenCalledWith(session, false));
    expect(emailSignInApi.answerFirstQuestion).toHaveBeenCalledWith({ questionToken: 'question-1', keepPassword: true,
      newPassword: undefined, deviceToken: undefined });
    await waitFor(() => expect(currentLocation()).toBe('/dreams'));
  });

  it('No, remove it asks for a new password that matches, and then goes to the second step when there is one', async () => {
    const user = userEvent.setup();
    vi.mocked(emailSignInApi.answerFirstQuestion)
      .mockRejectedValueOnce(new Error('Choose a new password to replace the one you did not create.'))
      .mockResolvedValueOnce({ status: 'TWO_FACTOR_REQUIRED', challengeToken: 'c', method: 'EMAIL', emailUnavailable: false,
        expiresAt: '2026-12-23T08:10:00Z' } as never);
    renderPage(<EmailFirstQuestionPage />, { route: '/sign-in/email/first', state: { question } });
    await user.click(screen.getByRole('button', { name: 'No, remove it' }));
    await user.type(screen.getByLabelText('New password'), 'Quiet-River-Stone-77');
    await user.type(screen.getByLabelText('Confirm new password'), 'Quiet-River-Stone-78');
    await user.click(screen.getByRole('button', { name: 'Remove it and set my new password' }));
    expect(screen.getByText('The new passwords do not match.')).toBeInTheDocument();
    expect(emailSignInApi.answerFirstQuestion).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Confirm new password'));
    await user.type(screen.getByLabelText('Confirm new password'), 'Quiet-River-Stone-77');
    await user.click(screen.getByRole('button', { name: 'Remove it and set my new password' }));
    expect(await screen.findByText('Choose a new password to replace the one you did not create.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove it and set my new password' }));
    await waitFor(() => expect(currentLocation()).toBe('/sign-in/two-factor'));
    expect(emailSignInApi.answerFirstQuestion).toHaveBeenLastCalledWith({ questionToken: 'question-1', keepPassword: false,
      newPassword: 'Quiet-River-Stone-77', deviceToken: undefined });
  });

  it('Back returns to the two answers', async () => {
    renderPage(<EmailFirstQuestionPage />, { route: '/sign-in/email/first', state: { question } });
    await userEvent.click(screen.getByRole('button', { name: 'No, remove it' }));
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: 'Yes, keep it' })).toBeInTheDocument();
  });

  it('an expired question says so', async () => {
    vi.mocked(emailSignInApi.answerFirstQuestion).mockRejectedValue(new Error('This question has expired. Sign in by email again.'));
    renderPage(<EmailFirstQuestionPage />, { route: '/sign-in/email/first', state: { question } });
    await userEvent.click(screen.getByRole('button', { name: 'Yes, keep it' }));
    expect(await screen.findByText('This question has expired. Sign in by email again.')).toBeInTheDocument();
  });
});
