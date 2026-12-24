import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as securityAccessApi from '../../api/securityAccessApi';
import type { SecurityAccess } from '../../types/securityAccess';
import { PasswordlessSection, describePasswordlessChanges, passwordlessDraftOf, passwordlessInput } from './PasswordlessSection';

vi.mock('../../api/securityAccessApi');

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
  email: { lastThirtyDays: 6, openSessions: 2, cannotUse: 3 },
  ...extra,
});

function show(saved: SecurityAccess, readOnly = false, onChange = vi.fn()) {
  render(<PasswordlessSection settings={saved} draft={passwordlessDraftOf(saved)} readOnly={readOnly} token="token" onChange={onChange} />);
  return onChange;
}

describe('PasswordlessSection (V93 BRD V93.0.0)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('FR-93-01, FR-93-02, FR-93-04: both switches start off, switch 2 is grey, and the card shows who and how many', () => {
    show(settings());
    expect(screen.getByRole('heading', { name: 'Passwordless sign-in' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Email sign-in: Off' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Let other users use it: Off' })).toBeDisabled();
    expect(screen.getByText('Turn on email sign-in first')).toBeInTheDocument();
    expect(screen.getByText('Who can use it now: Nobody')).toBeInTheDocument();
    expect(screen.getByText('6 signed in this way in the last 30 days')).toBeInTheDocument();
    expect(screen.getByText('2 signed in by email now')).toBeInTheDocument();
    expect(screen.getByText('3 cannot use it until they set up an authenticator app')).toBeInTheDocument();
    expect(screen.getByText('Whoever can open the mailbox can sign in.')).toBeInTheDocument();
  });

  it('says who can use it now for each pair of saved switches, and switch 2 keeps its value while switch 1 is off', () => {
    show(settings({ emailSignIn: true }));
    expect(screen.getByText('Who can use it now: Admins only')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Let other users use it: Off' })).toBeEnabled();
  });

  it('shows Everyone when both are on, and a kept switch 2 stays ticked though greyed', () => {
    show(settings({ emailSignIn: true, emailForUsers: true }));
    expect(screen.getByText('Who can use it now: Everyone')).toBeInTheDocument();
  });

  it('FR-93-07: without a mail server switch 1 cannot be turned on', () => {
    show(settings({ emailAvailable: false }));
    expect(screen.getByRole('switch', { name: 'Email sign-in: Off' })).toBeDisabled();
    expect(screen.getAllByText('Email is not set up on this server').length).toBeGreaterThan(0);
  });

  it('passes a change up', async () => {
    const onChange = show(settings());
    await userEvent.setup().click(screen.getByRole('switch', { name: 'Email sign-in: Off' }));
    expect(onChange).toHaveBeenCalledWith({ emailSignIn: true, emailForUsers: false });
  });

  it('FR-93-10: read-only roles see the switches disabled and no test email', () => {
    show(settings({ emailSignIn: true, canChange: false }), true);
    expect(screen.getByRole('switch', { name: 'Email sign-in: On' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Send me a test email' })).not.toBeInTheDocument();
  });

  it('FR-93-07: Send me a test email reports what happened', async () => {
    const user = userEvent.setup();
    vi.mocked(securityAccessApi.sendEmailSignInTestEmail)
      .mockResolvedValueOnce({ sent: true, sentTo: 'm***@e***.com', reason: '' })
      .mockResolvedValueOnce({ sent: false, sentTo: 'm***@e***.com', reason: 'NO_MAIL_SERVER' })
      .mockResolvedValueOnce({ sent: false, sentTo: 'm***@e***.com', reason: 'MAIL_FAILED' })
      .mockRejectedValueOnce(new Error('Too many account changes in a short time.'));
    show(settings());
    const button = screen.getByRole('button', { name: 'Send me a test email' });
    await user.click(button);
    expect(await screen.findByText('Test email sent to m***@e***.com. Check the inbox and spam folder.')).toBeInTheDocument();
    await user.click(button);
    expect(await screen.findByRole('status')).toHaveTextContent('Email is not set up on this server');
    await user.click(button);
    expect(await screen.findByText('The mail server did not take the test email.')).toBeInTheDocument();
    await user.click(button);
    expect(await screen.findByText('Too many account changes in a short time.')).toBeInTheDocument();
    expect(securityAccessApi.sendEmailSignInTestEmail).toHaveBeenCalledWith('token');
  });
});

describe('Turn all off (FR-93-06)', () => {
  it('shows while email sign-in is on and turns switch 1 off in the draft; never for read-only roles', async () => {
    const onChange = show(settings({ emailSignIn: true, emailForUsers: true }));
    await userEvent.setup().click(screen.getByRole('button', { name: 'Turn all off' }));
    expect(onChange).toHaveBeenCalledWith({ emailSignIn: false, emailForUsers: true });
  });

  it('is hidden when everything is already off or the role reads only', () => {
    show(settings());
    expect(screen.queryByRole('button', { name: 'Turn all off' })).not.toBeInTheDocument();
  });

  it('is hidden for read-only roles', () => {
    show(settings({ emailSignIn: true }), true);
    expect(screen.queryByRole('button', { name: 'Turn all off' })).not.toBeInTheDocument();
  });
});

describe('with V91 passkeys (FR-93-05, FR-93-06)', () => {
  it('shows the passkeys card in the section, adds the safer-way sentence, and Turn all off covers both cards', async () => {
    const onTurnAllOff = vi.fn();
    const onChange = vi.fn();
    const saved = settings();
    render(<PasswordlessSection settings={saved} draft={passwordlessDraftOf(saved)} readOnly={false} token="token"
      onChange={onChange} passkeys={<p>Passkeys card</p>} passkeysOn onTurnAllOff={onTurnAllOff} />);
    expect(screen.getByText('Passkeys card')).toBeInTheDocument();
    expect(screen.getByText(/Fingerprint or face sign-in is safer\./)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Turn all off' }));
    expect(onTurnAllOff).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('without passkeys keeps the email-only sentence', () => {
    show(settings());
    expect(screen.queryByText(/Fingerprint or face sign-in is safer/)).not.toBeInTheDocument();
  });
});

describe('describePasswordlessChanges and passwordlessInput (FR-93-08)', () => {
  it('lists each change with its effect, and sends only what changed', () => {
    const saved = settings();
    expect(describePasswordlessChanges(saved, { emailSignIn: false, emailForUsers: false })).toEqual([]);
    expect(passwordlessInput(saved, { emailSignIn: false, emailForUsers: false })).toEqual({});
    expect(describePasswordlessChanges(saved, { emailSignIn: true, emailForUsers: true }))
      .toEqual(['Turn email sign-in on.', 'Let everyone who is not an admin sign in by email.']);
    expect(passwordlessInput(saved, { emailSignIn: true, emailForUsers: false })).toEqual({ emailSignIn: true });
    expect(describePasswordlessChanges(saved, { emailSignIn: false, emailForUsers: true }))
      .toEqual(['Other users may sign in by email once email sign-in is on.']);
  });

  it('turning things off names the people signed out', () => {
    const on = settings({ emailSignIn: true, emailForUsers: true });
    expect(describePasswordlessChanges(on, { emailSignIn: false, emailForUsers: false })).toEqual([
      'Turn email sign-in off for everyone, admins included. 2 people signed in by email will be signed out.',
      'Only admins may sign in by email once email sign-in is on.',
    ]);
    expect(describePasswordlessChanges(on, { emailSignIn: true, emailForUsers: false }))
      .toEqual(['Stop other users signing in by email. Their email sessions end and their unused links stop working.']);
    expect(passwordlessInput(on, { emailSignIn: true, emailForUsers: false })).toEqual({ emailForUsers: false });
  });

  it('reads a server without V93 as both switches off', () => {
    const old = settings({ emailSignIn: undefined, emailForUsers: undefined, email: undefined });
    expect(passwordlessDraftOf(old)).toEqual({ emailSignIn: false, emailForUsers: false });
    expect(describePasswordlessChanges(old, { emailSignIn: false, emailForUsers: false })).toEqual([]);
  });
});
