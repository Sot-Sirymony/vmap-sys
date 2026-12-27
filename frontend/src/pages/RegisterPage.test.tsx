import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as securityAccessApi from '../api/securityAccessApi';
import { resetOfferedSignInMethods } from '../hooks/useOfferedSignInMethods';
import { renderPage } from '../test/render';
import { RegisterPage } from './RegisterPage';

vi.mock('../api/authApi');
vi.mock('../api/securityAccessApi');

describe('RegisterPage (V24 SA-FR-11)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetOfferedSignInMethods();
  });

  it('offers the password form and Google when both are on', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: true });
    renderPage(<RegisterPage />, { route: '/register', auth: { token: null, user: null } });
    expect(await screen.findByRole('button', { name: /Google/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
    expect(screen.getByText('or')).toBeInTheDocument();
  });

  it('offers Google only when password sign-in is off', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: false, google: true });
    renderPage(<RegisterPage />, { route: '/register', auth: { token: null, user: null } });
    expect(await screen.findByText('Sign-up with a password is turned off. Sign up with Google.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Google/ })).toBeInTheDocument();
    expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument();
  });

  it('says what the join code is for, or that it came with the link (V114 FR-114-19)', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false });
    const first = renderPage(<RegisterPage />, { route: '/register', auth: { token: null, user: null } });
    expect(screen.getByLabelText('Cohort join code (optional)')).toHaveAccessibleDescription('From your coach or program admin. You can also add it later.');
    first.unmount();
    renderPage(<RegisterPage />, { route: '/register?code=ABCD2345', auth: { token: null, user: null } });
    expect(screen.getByLabelText('Join code from your link')).toHaveValue('ABCD2345');
  });

  it('does not offer Google when nobody can use it (V114 FR-114-26)', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: false, google: false });
    renderPage(<RegisterPage />, { route: '/register', auth: { token: null, user: null } });
    expect(await screen.findByText('Sign-up is turned off. Ask your program admin for an invitation.')).toBeInTheDocument();
  });

  it('V114 (FR-114-29): says why the person is here while a question from Claude waits', async () => {
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false });
    sessionStorage.setItem('vms.connectRequest', 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG');
    try {
      renderPage(<RegisterPage />, { route: '/register', auth: { token: null, user: null } });
      expect(await screen.findByText('Sign in to connect Claude.')).toBeInTheDocument();
    } finally {
      sessionStorage.clear();
    }
  });
});
