import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/authApi';
import * as biometricApi from '../api/biometricApi';
import * as securityAccessApi from '../api/securityAccessApi';
import { resetOfferedSignInMethods } from '../hooks/useOfferedSignInMethods';
import { currentLocation, renderPage } from '../test/render';
import { LoginPage } from './LoginPage';

vi.mock('../api/authApi');
vi.mock('../api/oauthApi');
vi.mock('../api/securityAccessApi');
vi.mock('../api/biometricApi');

const webauthn = { supported: true, getPasskey: vi.fn() };
vi.mock('../utils/webauthn', async (original) => ({
  ...(await original<typeof import('../utils/webauthn')>()),
  passkeysSupported: () => webauthn.supported,
  getPasskey: (...args: unknown[]) => webauthn.getPasskey(...args),
}));

const { PasskeyCancelled } = await import('../utils/webauthn');
const session = { token: 'bio-token', user: { id: 1, fullName: 'Sok Chan', email: 'chan@example.com', role: 'USER' } };

/** V91 (FR-91-24 to FR-91-26, FR-91-30): Sign In with fingerprint or face. */
describe('LoginPage biometric sign-in', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    resetOfferedSignInMethods();
    webauthn.supported = true;
    vi.mocked(biometricApi.getBiometricSignInOptions).mockResolvedValue({ challenge: 'AQ' } as never);
    webauthn.getPasskey.mockResolvedValue({ id: 'x' });
    vi.mocked(biometricApi.verifyBiometricSignIn).mockResolvedValue(session as never);
  });

  it('shows nothing when switch 1 is off', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false, biometric: 'OFF' });
    renderPage(<LoginPage />, { route: '/login' });
    await waitFor(() => expect(securityAccessApi.getOfferedSignInMethods).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /fingerprint or face/ })).toBeNull();
  });

  it('with both switches on, signs in with no email and opens the page the person came from', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false, biometric: 'EVERYONE' });
    const { auth } = renderPage(<LoginPage />, { route: '/login', state: { from: { pathname: '/tasks' } } });
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in with fingerprint or face' }));
    await waitFor(() => expect(biometricApi.verifyBiometricSignIn).toHaveBeenCalledWith({ id: 'x' }, true));
    await waitFor(() => expect(auth.setSession).toHaveBeenCalledWith(session, true));
    // Navigation renders after the session is set; wait for it (flaky on slow CI otherwise).
    await waitFor(() => expect(currentLocation()).toBe('/tasks'));
  });

  it('with only switch 1 on, shows the small Admin link, and says plainly when the person cancels', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false, biometric: 'ADMINS' });
    webauthn.getPasskey.mockRejectedValueOnce(new PasskeyCancelled());
    const { auth } = renderPage(<LoginPage />, { route: '/login' });
    await userEvent.click(await screen.findByRole('button', { name: 'Admin: sign in with fingerprint or face' }));
    expect(await screen.findByText('Sign-in cancelled. Try again or use your password.')).toBeInTheDocument();
    expect(auth.setSession).not.toHaveBeenCalled();

    vi.mocked(biometricApi.verifyBiometricSignIn).mockRejectedValueOnce(new Error('Biometric sign-in is turned off. Use your password or Google.'));
    await userEvent.click(screen.getByRole('button', { name: 'Admin: sign in with fingerprint or face' }));
    expect(await screen.findByText('Biometric sign-in is turned off. Use your password or Google.')).toBeInTheDocument();
  });

  it('hides the button on a browser without passkeys', async () => {
    webauthn.supported = false;
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false, biometric: 'EVERYONE' });
    renderPage(<LoginPage />, { route: '/login' });
    await waitFor(() => expect(securityAccessApi.getOfferedSignInMethods).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /fingerprint or face/ })).toBeNull();
  });

  it('after a password sign-in, marks the offer as due only when biometric sign-in is on', async () => {
    vi.mocked(authApi.login).mockResolvedValue(session as never);
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false, biometric: 'EVERYONE' });
    renderPage(<LoginPage />, { route: '/login' });
    await screen.findByRole('button', { name: 'Sign in with fingerprint or face' });
    await userEvent.type(screen.getByLabelText('Email address'), 'chan@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(sessionStorage.getItem('vmap.biometricOfferDue')).toBe('1'));
  });
});
