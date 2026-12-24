import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import * as emailSignInApi from '../api/emailSignInApi';
import { currentLocation, renderPage } from '../test/render';
import { EmailSignInLinkPage } from './EmailSignInLinkPage';

vi.mock('../api/emailSignInApi');

const GONE = 'This link no longer works. Ask for a new one.';
const session = { token: 'access', refreshToken: 'refresh', userId: 4, fullName: 'Me', email: 'me@example.com', role: 'USER' };

function openLink(secret: string) {
  window.history.replaceState(null, '', `/sign-in/email/link${secret ? `#${secret}` : ''}`);
  return renderPage(<EmailSignInLinkPage />, { route: '/sign-in/email/link' });
}

/** V93 phase 4 (FR-93-25, FR-93-26, FR-93-28, FR-93-30): the page a sign-in link opens. */
describe('EmailSignInLinkPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('removes the secret from the address bar, shows the masked address and signs in only on Sign in', async () => {
    vi.mocked(emailSignInApi.checkEmailSignInLink).mockResolvedValue({ email: 'm*@e*.com', sameBrowser: true, rememberMe: true, returnPath: '/dreams' });
    vi.mocked(emailSignInApi.signInWithEmailLink).mockResolvedValue(session as never);
    const { auth } = openLink('the-secret');
    expect(window.location.hash).toBe('');
    expect(await screen.findByText('Sign in as m*@e*.com.')).toBeInTheDocument();
    expect(emailSignInApi.signInWithEmailLink).not.toHaveBeenCalled();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(auth.setSession).toHaveBeenCalledWith(session, true));
    await waitFor(() => expect(currentLocation()).toBe('/dreams'));
    expect(vi.mocked(emailSignInApi.signInWithEmailLink).mock.calls[0][0]).toMatchObject({ link: 'the-secret', rememberMe: true });
  });

  it('in another browser, Keep me signed in starts unticked and can be ticked', async () => {
    vi.mocked(emailSignInApi.checkEmailSignInLink).mockResolvedValue({ email: 'm*@e*.com', sameBrowser: false, rememberMe: false, returnPath: '/' });
    vi.mocked(emailSignInApi.signInWithEmailLink).mockResolvedValue(session as never);
    const { auth } = openLink('other-secret');
    const box = await screen.findByRole('checkbox', { name: 'Remember me on this device' });
    expect(box).not.toBeChecked();
    await userEvent.click(box);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(auth.setSession).toHaveBeenCalledWith(session, true));
    await waitFor(() => expect(currentLocation()).toBe('/'));
  });

  it('a used, old or wrong link says so with a way to ask again', async () => {
    vi.mocked(emailSignInApi.checkEmailSignInLink).mockRejectedValue(new ApiError(GONE, 410));
    openLink('used');
    expect(await screen.findByText(GONE)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ask for a new one' })).toHaveAttribute('href', '/sign-in/email');
  });

  it('without a secret, or when Sign in fails, the same answer', async () => {
    openLink('');
    expect(screen.getByText(GONE)).toBeInTheDocument();
    expect(emailSignInApi.checkEmailSignInLink).not.toHaveBeenCalled();
  });

  it('a link that stopped working between looking and signing in', async () => {
    vi.mocked(emailSignInApi.checkEmailSignInLink).mockResolvedValue({ email: 'm*@e*.com', sameBrowser: true, rememberMe: false, returnPath: '/' });
    vi.mocked(emailSignInApi.signInWithEmailLink).mockRejectedValue(new ApiError(GONE, 410));
    openLink('late');
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(GONE)).toBeInTheDocument();
  });
});
