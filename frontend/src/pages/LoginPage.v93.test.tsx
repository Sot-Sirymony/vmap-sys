import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as securityAccessApi from '../api/securityAccessApi';
import { resetGoogleSignInStatus } from '../components/common/GoogleSignInButton';
import { resetOfferedSignInMethods } from '../hooks/useOfferedSignInMethods';
import { currentLocation, renderPage } from '../test/render';
import { LoginPage } from './LoginPage';

vi.mock('../api/authApi');
vi.mock('../api/oauthApi');
vi.mock('../api/securityAccessApi');

/** V93 (FR-93-15): the way into email sign-in follows the two switches. */
describe('LoginPage with email sign-in (V93)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    resetGoogleSignInStatus();
    resetOfferedSignInMethods();
  });

  it('both switches on: a button for everyone, which carries the address and the page to return to', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false, email: 'EVERYONE' });
    renderPage(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.type(screen.getByLabelText('Email address'), 'me@example.com');
    await userEvent.click(await screen.findByRole('button', { name: 'Email me a sign-in link' }));
    expect(currentLocation()).toBe('/sign-in/email');
  });

  it('only switch 1 on: a small link for Admins', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false, email: 'ADMINS' });
    renderPage(<LoginPage />, { route: '/login' });
    expect(await screen.findByRole('button', { name: 'Admin: sign in by email' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Email me a sign-in link' })).not.toBeInTheDocument();
  });

  it('switch 1 off: Sign In looks as before', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false, email: 'OFF' });
    renderPage(<LoginPage />, { route: '/login' });
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('button', { name: /sign in by email|sign-in link/i })).not.toBeInTheDocument();
  });
});
