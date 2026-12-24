import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as emailSignInApi from '../api/emailSignInApi';
import { currentLocation, renderPage } from '../test/render';
import { EmailSignInPage } from './EmailSignInPage';

vi.mock('../api/emailSignInApi');

const ON_ITS_WAY = 'If this address can use email sign-in, an email is on its way. It works for 10 minutes.';
const session = { token: 'access', refreshToken: 'refresh', userId: 4, fullName: 'Me', email: 'me@example.com', role: 'USER' };

/** V93 phase 4 (FR-93-21, FR-93-22, FR-93-27): ask for the email, then type its code in this browser. */
describe('EmailSignInPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(emailSignInApi.requestEmailSignIn).mockResolvedValue({ message: ON_ITS_WAY, expiresInSeconds: 600, resendAfterSeconds: 60 });
  });
  afterEach(() => vi.useRealTimers());

  async function ask(user = userEvent.setup()) {
    renderPage(<EmailSignInPage />, { route: '/sign-in/email', state: { from: '/tasks', remember: false, email: 'me@example.com' } });
    expect(screen.getByLabelText('Email address')).toHaveValue('me@example.com');
    expect(screen.getByRole('checkbox', { name: 'Remember me on this device' })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Email me a sign-in link' }));
    expect(await screen.findByText(ON_ITS_WAY)).toHaveAttribute('role', 'status');
    return user;
  }

  it('asks with this browser key and the page to return to, then signs in with the code', async () => {
    vi.mocked(emailSignInApi.signInWithEmailCode).mockResolvedValue(session as never);
    const user = await ask();
    const request = vi.mocked(emailSignInApi.requestEmailSignIn).mock.calls[0][0];
    expect(request).toMatchObject({ email: 'me@example.com', rememberMe: false, returnPath: '/tasks', language: 'en' });
    expect(request.browserId).toMatch(/^[0-9a-f]{48}$/);
    const code = screen.getByLabelText('8-digit code');
    expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await user.type(code, '1234 5678');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(currentLocation()).toBe('/tasks'));
    expect(emailSignInApi.signInWithEmailCode).toHaveBeenCalledWith({ email: 'me@example.com', code: '12345678',
      browserId: request.browserId, deviceToken: undefined });
  });

  it('a wrong code says so and clears the field; the first-time question comes next when there is one', async () => {
    vi.mocked(emailSignInApi.signInWithEmailCode)
      .mockRejectedValueOnce(new Error('That code did not work. Check the newest email, or ask for a new one.'))
      .mockResolvedValueOnce({ status: 'EMAIL_FIRST_QUESTION', questionToken: 'q', email: 'm***', expiresAt: '', rememberMe: false,
        returnPath: '/' } as never);
    const user = await ask();
    await user.type(screen.getByLabelText('8-digit code'), '00000000');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('That code did not work. Check the newest email, or ask for a new one.')).toBeInTheDocument();
    expect(screen.getByLabelText('8-digit code')).toHaveValue('');
    await user.type(screen.getByLabelText('8-digit code'), '12345678');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(currentLocation()).toBe('/sign-in/email/first'));
  });

  it('Send again waits 60 seconds, and a refused request is shown', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = await ask(userEvent.setup({ advanceTimers: vi.advanceTimersByTime }));
    expect(screen.getByRole('button', { name: /^Send again in \d+s$/ })).toBeDisabled();
    for (let second = 0; second < 61; second++) {
      await act(async () => {
        vi.advanceTimersByTime(1000);
      });
    }
    vi.mocked(emailSignInApi.requestEmailSignIn).mockRejectedValueOnce(new Error('Too many sign-in emails for this address. Try again later.'));
    await user.click(await screen.findByRole('button', { name: 'Send again' }));
    expect(await screen.findByText('Too many sign-in emails for this address. Try again later.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Use your password instead' })).toHaveAttribute('href', '/login');
    vi.useRealTimers();
  });

  it('a request the server refuses stays on the form', async () => {
    vi.mocked(emailSignInApi.requestEmailSignIn).mockRejectedValue(new Error('Email sign-in is turned off. Sign in with your password or Google.'));
    renderPage(<EmailSignInPage />, { route: '/sign-in/email' });
    await userEvent.type(screen.getByLabelText('Email address'), 'me@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Email me a sign-in link' }));
    expect(await screen.findByText('Email sign-in is turned off. Sign in with your password or Google.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Remember me on this device' })).toBeChecked();
  });
});
