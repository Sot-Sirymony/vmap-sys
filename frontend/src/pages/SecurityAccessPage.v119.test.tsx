import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import * as behaviourCheckApi from '../api/behaviourCheckApi';
import * as connectorApi from '../api/connectorApi';
import * as securityAccessApi from '../api/securityAccessApi';
import { currentLocation, renderPage } from '../test/render';
import type { BehaviourAccess } from '../types/behaviourCheck';
import type { SecurityAccess } from '../types/securityAccess';
import { SecurityAccessPage } from './SecurityAccessPage';

vi.mock('../api/securityAccessApi');
vi.mock('../api/behaviourCheckApi');
vi.mock('../api/connectorApi');
vi.mock('../api/stepUpApi', () => ({
  getStepUpStatus: vi.fn().mockRejectedValue(new Error('off')),
  stepUpHeader: () => ({}),
  requestStepUpCode: vi.fn().mockResolvedValue({ challengeId: 5, sentTo: 'm***@example.com', expiresAt: null, resendAfter: null, delivery: 'SMTP' }),
  verifyStepUpCode: vi.fn().mockResolvedValue({ verified: true, challengeId: 5, windowUntil: null }),
}));

const admin = { auth: { user: { id: 1, fullName: 'Me', email: 'me@example.com', role: 'ADMIN', permissions: ['USE_OWN_PLAN', 'MANAGE_ROLES', 'VIEW_SECURITY_LOG'] } } };
const access = (extra: Partial<SecurityAccess> = {}): SecurityAccess => ({
  passwordSignIn: true, googleSignIn: true, twoFactorScope: 'PRIVILEGED', googleAvailable: true, canChange: true,
  updatedAt: '2026-11-23T08:00:00Z', updatedBy: null,
  password: { accounts: 40, onlyWay: 0, openSessions: 12 }, google: { accounts: 10, onlyWay: 0, openSessions: 3 }, ...extra,
});
const behaviour = (extra: Partial<BehaviourAccess> = {}): BehaviourAccess => ({
  behaviourCheck: false, forUsers: false, action: 'RECORD', whoCanUse: 'NOBODY', canChange: true, waitingForTest: true, verifyAvailable: true,
  counts: { agreed: 0, learning: 0, ready: 0, warnedLast7Days: 0 }, weeks: [], ...extra,
});
const connector = (mode: 'OFF' | 'PILOT' | 'ALL') => ({ mode, mcpUrl: 'https://vms.example/mcp', pilotUsers: [] });

async function changeAllThree() {
  await userEvent.click(await screen.findByRole('switch', { name: 'Google sign-in: On' }));
  await userEvent.click(await screen.findByRole('switch', { name: 'Behaviour check: Off' }));
  await userEvent.click(await screen.findByRole('radio', { name: /^Off/ }));
}

const bar = () => screen.getByRole('region', { name: 'Unsaved changes' });

/** V119 (FR-119-11 to FR-119-18): one bar and one window for the whole page. */
describe('SecurityAccessPage V119', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(securityAccessApi.getSecurityAccess).mockResolvedValue(access());
    vi.mocked(behaviourCheckApi.getBehaviourAccess).mockResolvedValue(behaviour());
    vi.mocked(connectorApi.getConnectorAdminSettings).mockResolvedValue(connector('PILOT') as never);
    vi.mocked(connectorApi.getConnectorClients).mockResolvedValue([]);
  });

  it('AC-119-13: one window lists the changes by section; a refused part is named and the others are saved', async () => {
    vi.mocked(securityAccessApi.updateSecurityAccess).mockRejectedValueOnce(new Error('4 people can only sign in with Google.'))
      .mockResolvedValue(access({ googleSignIn: false }));
    vi.mocked(behaviourCheckApi.updateBehaviourAccess).mockResolvedValue(behaviour({ behaviourCheck: true, whoCanUse: 'ADMINS' }));
    vi.mocked(connectorApi.setConnectorMode).mockResolvedValue(connector('OFF') as never);
    renderPage(<SecurityAccessPage />, admin);
    await changeAllThree();
    expect(bar()).toHaveTextContent('3 unsaved changes');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Save changes' }));
    const dialog = screen.getByRole('dialog', { name: 'Save these changes?' });
    const part = (name: string) => within(dialog).getByRole('region', { name });
    expect(part('Claude connector')).toHaveTextContent('Turn the Claude connector off. Connected apps stop at once.');
    expect(part('Behaviour check')).toHaveTextContent('Turn the behaviour check on.');
    const confirm = within(dialog).getByRole('button', { name: 'Confirm and save' });
    expect(confirm).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText('Reason'), 'Trying it with admins');
    await userEvent.click(confirm);

    await waitFor(() => expect(part('Claude connector')).toHaveTextContent('Saved.'));
    expect(part('Behaviour check')).toHaveTextContent('Saved.');
    expect(part('Sign-in methods')).toHaveTextContent('Not saved');
    expect(part('Sign-in methods')).toHaveTextContent('4 people can only sign in with Google.');

    // Only the refused part is sent again.
    await userEvent.click(confirm);
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(securityAccessApi.updateSecurityAccess).toHaveBeenCalledTimes(2);
    expect(behaviourCheckApi.updateBehaviourAccess).toHaveBeenCalledTimes(1);
    expect(connectorApi.setConnectorMode).toHaveBeenCalledTimes(1);
    expect(behaviourCheckApi.updateBehaviourAccess).toHaveBeenCalledWith('token',
      { behaviourCheck: true, forUsers: false, action: 'RECORD', reason: 'Trying it with admins' }, undefined);
    expect(screen.getByRole('region', { name: 'Changes saved' })).toHaveTextContent('Saved.');
    // FR-119-11: the message goes with the next change.
    await userEvent.click(screen.getByRole('switch', { name: 'Google sign-in: Off' }));
    expect(screen.queryByRole('region', { name: 'Changes saved' })).not.toBeInTheDocument();
  });

  it('FR-119-15: the behaviour check keeps its own code; closing the code window sends nothing more', async () => {
    const wantsCode = new ApiError("Verify it's you to continue.", 403, 'STEP_UP_REQUIRED', undefined, 'ADMIN_SECURITY_ACCESS');
    vi.mocked(behaviourCheckApi.updateBehaviourAccess).mockRejectedValueOnce(wantsCode).mockRejectedValueOnce(wantsCode)
      .mockResolvedValue(behaviour({ behaviourCheck: true, whoCanUse: 'ADMINS' }));
    renderPage(<SecurityAccessPage />, admin);
    await userEvent.click(await screen.findByRole('switch', { name: 'Behaviour check: Off' }));
    await userEvent.click(within(bar()).getByRole('button', { name: 'Save changes' }));
    const dialog = screen.getByRole('dialog', { name: 'Save these changes?' });
    await userEvent.type(within(dialog).getByLabelText('Reason'), 'Trying it with admins');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm and save' }));
    const code = await screen.findByRole('dialog', { name: /Verify it's you/ });
    await userEvent.click(within(code).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(code).not.toBeInTheDocument());
    expect(within(dialog).queryByText('Not saved')).not.toBeInTheDocument();
    expect(within(dialog).getByLabelText('Reason')).toHaveValue('Trying it with admins');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm and save' }));
    await userEvent.type(within(await screen.findByRole('dialog', { name: /Verify it's you/ })).getByRole('textbox'), '123456');
    await waitFor(() => expect(behaviourCheckApi.updateBehaviourAccess).toHaveBeenLastCalledWith('token',
      { behaviourCheck: true, forUsers: false, action: 'RECORD', reason: 'Trying it with admins' }, 5));
    expect(await screen.findByText('Who can use it now: Admins only')).toBeInTheDocument();
  });

  it('FR-119-14: the connector alone needs no reason; Discard puts every part back', async () => {
    renderPage(<SecurityAccessPage />, admin);
    await changeAllThree();
    await userEvent.click(within(bar()).getByRole('button', { name: 'Discard' }));
    expect(screen.queryByRole('region', { name: 'Unsaved changes' })).not.toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Google sign-in: On' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Everyone' }));
    await userEvent.click(within(bar()).getByRole('button', { name: 'Save changes' }));
    expect(screen.queryByLabelText('Reason')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm and save' })).toBeEnabled();
  });

  it('AC-119-05: closing the window with a typed reason asks first', async () => {
    renderPage(<SecurityAccessPage />, admin);
    await userEvent.click(await screen.findByRole('switch', { name: 'Google sign-in: On' }));
    await userEvent.click(within(bar()).getByRole('button', { name: 'Save changes' }));
    const dialog = screen.getByRole('dialog', { name: 'Save these changes?' });
    await userEvent.type(within(dialog).getByLabelText('Reason'), 'Google goes');
    await userEvent.keyboard('{Escape}');
    const question = screen.getByRole('dialog', { name: 'The reason you typed is not saved.' });
    await userEvent.click(within(question).getByRole('button', { name: 'Stay on this page' }));
    await waitFor(() => expect(question).not.toBeInTheDocument());
    expect(within(dialog).getByLabelText('Reason')).toHaveValue('Google goes');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(bar()).toBeInTheDocument();
  });

  it('AC-119-01: a link away asks while something is changed, also for a half-typed address', async () => {
    renderPage(<><Link to="/tasks">Tasks</Link><SecurityAccessPage /></>, admin);
    await userEvent.type(await screen.findByLabelText('Email address'), 'da');
    await userEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    const question = screen.getByRole('dialog', { name: 'Something you typed is not saved.' });
    expect(question).not.toHaveTextContent('da@');
    await userEvent.click(within(question).getByRole('button', { name: 'Stay on this page' }));
    await userEvent.click(await screen.findByRole('switch', { name: 'Google sign-in: On' }));
    await userEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    expect(screen.getByRole('dialog', { name: 'The changes on Security access are not saved.' })).toBeInTheDocument();
    expect(currentLocation()).toBe('/');
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    expect(currentLocation()).toBe('/tasks');
  });
});
