import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as securityAccessApi from '../api/securityAccessApi';
import { renderPage } from '../test/render';
import type { SecurityAccess } from '../types/securityAccess';
import { SecurityAccessPage } from './SecurityAccessPage';

vi.mock('../api/securityAccessApi');
vi.mock('../api/stepUpApi', () => ({ getStepUpStatus: vi.fn().mockRejectedValue(new Error('off')), stepUpHeader: () => ({}) }));

const admin = { auth: { user: { id: 1, fullName: 'Me', email: 'me@example.com', role: 'ADMIN', permissions: ['USE_OWN_PLAN', 'MANAGE_ROLES', 'VIEW_SECURITY_LOG'] } } };

const settings = (extra: Partial<SecurityAccess> = {}): SecurityAccess => ({
  passwordSignIn: true,
  googleSignIn: true,
  twoFactorScope: 'PRIVILEGED',
  googleAvailable: true,
  canChange: true,
  updatedAt: '2026-12-23T08:00:00Z',
  updatedBy: null,
  password: { accounts: 40, onlyWay: 30, openSessions: 12 },
  google: { accounts: 10, onlyWay: 4, openSessions: 3 },
  emailSignIn: false,
  emailForUsers: false,
  emailAvailable: true,
  email: { lastThirtyDays: 0, openSessions: 0, cannotUse: 1 },
  ...extra,
});

describe('SecurityAccessPage with email sign-in (V93 BRD V93.0.0)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(securityAccessApi.getSecurityAccess).mockResolvedValue(settings());
  });

  it('FR-93-01, FR-93-08: the section follows Sign-in methods and a change is saved the V24 way, sending only what changed', async () => {
    const user = userEvent.setup();
    vi.mocked(securityAccessApi.updateSecurityAccess).mockResolvedValue(settings({ emailSignIn: true, updatedBy: 'Me' }));
    renderPage(<SecurityAccessPage />, admin);
    await user.click(await screen.findByRole('switch', { name: 'Email sign-in: Off' }));
    await user.click(within(screen.getByRole('region', { name: 'Unsaved changes' })).getByRole('button', { name: 'Save changes' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Turn email sign-in on.')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Reason'), 'Admins try it first');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm and save' }));
    await waitFor(() => expect(securityAccessApi.updateSecurityAccess).toHaveBeenCalledWith('token',
      { passwordSignIn: true, googleSignIn: true, twoFactorScope: 'PRIVILEGED', emailSignIn: true, reason: 'Admins try it first' }, undefined));
    expect(await screen.findByRole('switch', { name: 'Email sign-in: On' })).toBeChecked();
    expect(screen.queryByRole('region', { name: 'Unsaved changes' })).not.toBeInTheDocument();
  });

  it('Discard puts the email switches back', async () => {
    const user = userEvent.setup();
    renderPage(<SecurityAccessPage />, admin);
    await user.click(await screen.findByRole('switch', { name: 'Email sign-in: Off' }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(screen.getByRole('switch', { name: 'Email sign-in: Off' })).not.toBeChecked();
  });
});

describe('SecurityAccessPage with email sign-in and V91 passkeys (FR-93-06)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows the passkeys card inside the Passwordless section, and Turn all off sends switch 1 of both as off', async () => {
    const user = userEvent.setup();
    const saved = settings({
      emailSignIn: true,
      biometricSignIn: true,
      biometricForUsers: false,
      biometricAvailable: true,
      biometric: { people: 2, devices: 3, openSessions: 1, othersOpenSessions: 0 },
    });
    vi.mocked(securityAccessApi.getSecurityAccess).mockResolvedValue(saved);
    vi.mocked(securityAccessApi.updateSecurityAccess).mockResolvedValue(settings());
    renderPage(<SecurityAccessPage />, admin);
    const section = await screen.findByRole('region', { name: 'Passwordless sign-in' });
    expect(within(section).getByText(/Fingerprint or face sign-in is safer\./)).toBeInTheDocument();
    await user.click(within(section).getByRole('button', { name: 'Turn all off' }));
    await user.click(within(screen.getByRole('region', { name: 'Unsaved changes' })).getByRole('button', { name: 'Save changes' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Reason'), 'Stop passwordless for now');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm and save' }));
    await waitFor(() => expect(securityAccessApi.updateSecurityAccess).toHaveBeenCalledWith('token',
      { passwordSignIn: true, googleSignIn: true, twoFactorScope: 'PRIVILEGED', biometricSignIn: false, emailSignIn: false,
        reason: 'Stop passwordless for now' }, undefined));
  });
});
