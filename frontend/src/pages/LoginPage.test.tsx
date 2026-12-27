import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/authApi';
import * as securityAccessApi from '../api/securityAccessApi';
import { resetGoogleSignInStatus } from '../components/common/GoogleSignInButton';
import { setCurrentLanguage } from '../i18n/translate';
import { currentLocation, renderPage } from '../test/render';
import { LoginPage } from './LoginPage';

vi.mock('../api/authApi');
vi.mock('../api/oauthApi');
vi.mock('../api/securityAccessApi');

const REMEMBERED_EMAIL_KEY = 'visionMappingRememberedEmail';
const session = { token: 'new-token', user: { id: 1, fullName: 'Sok Chan', email: 'chan@example.com', role: 'USER' } };

const email = () => screen.getByLabelText('Email address');
const password = () => screen.getByLabelText('Password');

/** BRD 12 CAC-06, CLAUDE.md "Testing Requirements": login form validation. */
describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(authApi.login).mockResolvedValue(session as never);
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: true });
    resetGoogleSignInStatus();
  });
  afterEach(() => setCurrentLanguage('en'));

  it('requires an email address and a password before signing in', async () => {
    renderPage(<LoginPage />, { route: '/login' });
    expect(email()).toBeRequired();
    expect(email()).toHaveAttribute('type', 'email');
    expect(password()).toBeRequired();

    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(authApi.login).not.toHaveBeenCalled();

    await userEvent.type(email(), 'not-an-email');
    await userEvent.type(password(), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(email()).toBeInvalid();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('signs in, remembers only the email, and opens the page the person was sent from', async () => {
    const { auth } = renderPage(<LoginPage />, { route: '/login', state: { from: { pathname: '/tasks' } } });
    await userEvent.type(email(), 'chan@example.com');
    await userEvent.type(password(), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(authApi.login).toHaveBeenCalledWith({ email: 'chan@example.com', password: 'Password123', rememberMe: true });
    await waitFor(() => expect(auth.setSession).toHaveBeenCalledWith(session, true));
    // Navigation renders after the session is set; wait for it (flaky on slow CI otherwise).
    await waitFor(() => expect(currentLocation()).toBe('/tasks'));
    expect(localStorage.getItem(REMEMBERED_EMAIL_KEY)).toBe('chan@example.com');
    // The password is never written to the browser's storage.
    expect(JSON.stringify({ ...localStorage })).not.toContain('Password123');
  });

  it('forgets the email when the person chooses not to be remembered', async () => {
    localStorage.setItem(REMEMBERED_EMAIL_KEY, 'chan@example.com');
    const { auth } = renderPage(<LoginPage />, { route: '/login' });
    expect(email()).toHaveValue('chan@example.com');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Remember me on this device' }));
    await userEvent.type(password(), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(auth.setSession).toHaveBeenCalledWith(session, false));
    expect(localStorage.getItem(REMEMBERED_EMAIL_KEY)).toBeNull();
    // Navigation renders after the session is set; wait for it (flaky on slow CI otherwise).
    await waitFor(() => expect(currentLocation()).toBe('/'));
  });

  it('shows why sign-in failed and stays on the form, without opening a session', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new Error('Invalid email or password.'));
    const { auth } = renderPage(<LoginPage />, { route: '/login' });
    await userEvent.type(email(), 'chan@example.com');
    await userEvent.type(password(), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
    expect(auth.setSession).not.toHaveBeenCalled();
    expect(currentLocation()).toBe('/login');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('explains that a session ended, and clears the notice on the next attempt', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new Error('Invalid email or password.'));
    renderPage(<LoginPage />, { route: '/login', state: { notice: 'Your session ended. Sign in again.', sessionExpired: true } });
    expect(screen.getByText('Your session ended. Sign in again.')).toBeInTheDocument();
    await userEvent.type(email(), 'chan@example.com');
    await userEvent.type(password(), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
    expect(screen.queryByText('Your session ended. Sign in again.')).not.toBeInTheDocument();
  });

  it('offers Google sign-in, password recovery and registration', async () => {
    renderPage(<LoginPage />, { route: '/login' });
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute('href', '/forgot-password');
    expect(screen.getByRole('link', { name: 'Create one' })).toHaveAttribute('href', '/register');
    await userEvent.click(await screen.findByRole('button', { name: /Google/ }));
    expect(currentLocation()).toBe('/oauth/google');
  });

  it('goes to the second step when two-step sign-in is on (V21 TF-FR-10)', async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      status: 'TWO_FACTOR_REQUIRED', challengeToken: 'c', method: 'TOTP', emailUnavailable: false, expiresAt: '2026-11-22T10:05:00Z',
    } as never);
    const { auth } = renderPage(<LoginPage />, { route: '/login', state: { from: { pathname: '/tasks' } } });
    await userEvent.type(email(), 'chan@example.com');
    await userEvent.type(password(), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(currentLocation()).toBe('/sign-in/two-factor'));
    expect(auth.setSession).not.toHaveBeenCalled();
  });

  it('sends the remembered-device token of this browser with the sign-in (V21 TF-FR-22)', async () => {
    localStorage.setItem('vms.deviceToken', 'device-1');
    renderPage(<LoginPage />, { route: '/login' });
    await userEvent.type(email(), 'chan@example.com');
    await userEvent.type(password(), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(authApi.login).toHaveBeenCalledWith(expect.objectContaining({ deviceToken: 'device-1' })));
  });

  it('hides Google sign-in when the server has not set it up (V14 GA-FR-03)', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false });
    renderPage(<LoginPage />, { route: '/login' });
    await waitFor(() => expect(securityAccessApi.getOfferedSignInMethods).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /Google/ })).not.toBeInTheDocument();
    expect(screen.queryByText('or sign in with email')).not.toBeInTheDocument();
  });

  it('V24 SA-FR-13: with password sign-in off it offers Google, and keeps a password link for admins', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: false, google: true });
    renderPage(<LoginPage />, { route: '/login' });
    expect(await screen.findByText('Password sign-in is turned off. Sign in with Google.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Google/ })).toBeInTheDocument();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    expect(screen.queryByText('or sign in with email')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in with a password' }));
    expect(password()).toBeInTheDocument();
  });

  it('shows the form in Khmer (COV-NFR-08)', () => {
    setCurrentLanguage('km');
    renderPage(<LoginPage />, { route: '/login' });
    expect(screen.getByRole('button', { name: 'ចូល' })).toBeInTheDocument();
    expect(screen.getByLabelText('អាសយដ្ឋានអ៊ីមែល')).toBeRequired();
  });

  it.each([
    [{ google: true }, 'Password sign-in is turned off. Sign in with Google.'],
    [{ google: true, email: 'EVERYONE' }, 'Password sign-in is turned off. Sign in with Google or an email link.'],
    [{ google: false, email: 'EVERYONE' }, 'Password sign-in is turned off. Sign in with an email link.'],
    [{ google: false, email: 'ADMINS' }, 'Password sign-in is turned off. Ask your program admin for help.'],
  ] as const)('V114 (FR-114-26): with password sign-in off, names the ways really offered: %o', async (offered, text) => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: false, ...offered });
    renderPage(<LoginPage />, { route: '/login' });
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('V114 (FR-114-24): comes back from another way in with the wanted page, "Remember me" and the address', async () => {
    const { auth } = renderPage(<LoginPage />, { route: '/login', state: { from: '/goals/5?tab=steps', remember: false, email: 'chan@example.com' } });
    expect(email()).toHaveValue('chan@example.com');
    expect(screen.getByRole('checkbox', { name: 'Remember me on this device' })).not.toBeChecked();
    await userEvent.type(password(), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(auth.setSession).toHaveBeenCalledWith(session, false));
    await waitFor(() => expect(currentLocation()).toBe('/goals/5?tab=steps'));
  });

  it('V114 (FR-114-29): says why the person is here while a question from Claude waits', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false });
    sessionStorage.setItem('vms.connectRequest', 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG');
    try {
      renderPage(<LoginPage />, { route: '/login', auth: { token: null, user: null } });
      expect(await screen.findByText('Sign in to connect Claude.')).toBeInTheDocument();
    } finally {
      sessionStorage.clear();
    }
  });
});
