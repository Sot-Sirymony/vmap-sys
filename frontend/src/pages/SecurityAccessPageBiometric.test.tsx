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
const viewer = { auth: { user: { id: 2, fullName: 'Coach', email: 'c@example.com', role: 'COACH', permissions: ['USE_OWN_PLAN', 'VIEW_SECURITY_LOG'] } } };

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
  biometricSignIn: false,
  biometricForUsers: false,
  biometricAvailable: true,
  biometric: { people: 2, devices: 3, openSessions: 20, othersOpenSessions: 14 },
  ...extra,
});

const toggle = (name: RegExp) => screen.getByRole('switch', { name });

/** V91 (BRD 91.0.0) phase 2: the Biometric sign-in card on the Security access page (FR-91-01 to FR-91-11). */
describe('SecurityAccessPage biometric switches (V91)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(securityAccessApi.getSecurityAccess).mockResolvedValue(settings());
  });

  it('FR-91-01 to FR-91-06: both switches start off, switch 2 is grey, and the card says who can use it', async () => {
    renderPage(<SecurityAccessPage />, admin);
    expect(await screen.findByRole('switch', { name: 'Biometric sign-in: Off' })).not.toBeChecked();
    expect(toggle(/^Let other users use it/)).toBeDisabled();
    expect(screen.getByText('Turn on biometric sign-in first')).toBeInTheDocument();
    expect(screen.getByText('Who can use it now: Nobody')).toBeInTheDocument();
    expect(screen.getByText('2 people added a device')).toBeInTheDocument();
    expect(screen.getByText('3 devices')).toBeInTheDocument();
    expect(screen.getByText('VMS never receives a fingerprint or face. A device may let the person use its PIN instead.')).toBeInTheDocument();
  });

  it('FR-91-07: turning switch 1 on sends only that switch, with a reason, through Verify it\'s you', async () => {
    const user = userEvent.setup();
    vi.mocked(securityAccessApi.updateSecurityAccess).mockResolvedValue(settings({ biometricSignIn: true, updatedBy: 'Me' }));
    renderPage(<SecurityAccessPage />, admin);
    await user.click(await screen.findByRole('switch', { name: /^Biometric sign-in/ }));
    expect(toggle(/^Let other users use it/)).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Turn biometric sign-in on.')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Reason'), 'Admins try it first');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm and save' }));
    await waitFor(() => expect(securityAccessApi.updateSecurityAccess).toHaveBeenCalledWith('token',
      { passwordSignIn: true, googleSignIn: true, twoFactorScope: 'PRIVILEGED', biometricSignIn: true, reason: 'Admins try it first' }, undefined));
    expect(await screen.findByText('Who can use it now: Admins only')).toBeInTheDocument();
  });

  it('FR-91-08: the confirm window states the effect in numbers', async () => {
    const user = userEvent.setup();
    vi.mocked(securityAccessApi.getSecurityAccess).mockResolvedValue(settings({ biometricSignIn: true, biometricForUsers: true }));
    renderPage(<SecurityAccessPage />, admin);
    expect(await screen.findByText('Who can use it now: Everyone')).toBeInTheDocument();
    await user.click(toggle(/^Let other users use it/));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(within(screen.getByRole('dialog')).getByText('Stop other users using biometric sign-in. 14 people signed in this way will be signed out. '
      + 'They can still use their password or Google.')).toBeInTheDocument();
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Discard' }));

    await user.click(toggle(/^Biometric sign-in/));
    // Switch 2 keeps its value while greyed out (FR-91-02).
    expect(toggle(/^Let other users use it/)).toBeChecked();
    expect(toggle(/^Let other users use it/)).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(within(screen.getByRole('dialog')).getByText(/Turn biometric sign-in off for everyone, admins included. 20 people/)).toBeInTheDocument();
  });

  it('FR-91-11: not set up on this server, switch 1 cannot be turned on', async () => {
    vi.mocked(securityAccessApi.getSecurityAccess).mockResolvedValue(settings({ biometricAvailable: false }));
    renderPage(<SecurityAccessPage />, admin);
    expect(await screen.findByRole('switch', { name: /^Biometric sign-in/ })).toBeDisabled();
    expect(screen.getByText('Not set up on this server')).toBeInTheDocument();
  });

  it('FR-91-10: View security log sees both switches but cannot change them', async () => {
    vi.mocked(securityAccessApi.getSecurityAccess).mockResolvedValue(settings({ canChange: false, biometricSignIn: true }));
    renderPage(<SecurityAccessPage />, viewer);
    expect(await screen.findByRole('switch', { name: 'Biometric sign-in: On' })).toBeDisabled();
    expect(toggle(/^Let other users use it/)).toBeDisabled();
  });
});
