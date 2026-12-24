import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/apiClient';
import * as behaviourCheckApi from '../../api/behaviourCheckApi';
import { renderPage } from '../../test/render';
import type { BehaviourAccess } from '../../types/behaviourCheck';
import { BehaviourAccessCard, countText, describeBehaviourChanges } from './BehaviourAccessCard';

vi.mock('../../api/behaviourCheckApi');
vi.mock('../../api/stepUpApi', () => ({
  stepUpHeader: () => ({}),
  requestStepUpCode: vi.fn().mockResolvedValue({ challengeId: 5, sentTo: 'm***@example.com', expiresAt: null, resendAfter: null, delivery: 'SMTP' }),
  verifyStepUpCode: vi.fn().mockResolvedValue({ verified: true, challengeId: 5, windowUntil: null }),
}));

const settings = (extra: Partial<BehaviourAccess> = {}): BehaviourAccess => ({
  behaviourCheck: false,
  forUsers: false,
  action: 'RECORD',
  whoCanUse: 'NOBODY',
  canChange: true,
  waitingForTest: true,
  verifyAvailable: true,
  counts: { agreed: 0, learning: 0, ready: 0, warnedLast7Days: 0 },
  weeks: [],
  ...extra,
});

/** V92 (FR-92-01 to FR-92-08, FR-92-39): the behaviour check on the Security access page. */
describe('BehaviourAccessCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(behaviourCheckApi.getBehaviourAccess).mockResolvedValue(settings());
  });

  it('starts with both switches off, switch 2 greyed out, and only recording', async () => {
    renderPage(<BehaviourAccessCard token="t" />, { role: 'ADMIN' });
    expect(await screen.findByRole('switch', { name: 'Behaviour check: Off' })).not.toBeChecked();
    expect(screen.getByRole('heading', { name: 'Checks during a session' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Let other users use it: Off' })).toBeDisabled();
    expect(screen.getByText('Turn on the behaviour check first')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Only record (test)' })).toBeChecked();
    expect(screen.getByText('VMS measures timing only, never what is typed. It can be wrong. Each person must agree first.')).toBeInTheDocument();
    expect(screen.getByText('Who can use it now: Nobody')).toBeInTheDocument();
    expect(screen.getByText('No warnings or checks yet.')).toBeInTheDocument();
  });

  it('marks "Ask to verify" as waiting for the 4-week test', async () => {
    renderPage(<BehaviourAccessCard token="t" />, { role: 'ADMIN' });
    await userEvent.click(await screen.findByRole('radio', { name: 'Ask to verify' }));
    expect(screen.getByText(/Waiting for the 4-week test/)).toBeInTheDocument();
  });

  it('saves with a reason and a fresh code, then shows the new state', async () => {
    vi.mocked(behaviourCheckApi.updateBehaviourAccess)
      .mockRejectedValueOnce(new ApiError("Verify it's you to continue.", 403, 'STEP_UP_REQUIRED', undefined, 'ADMIN_SECURITY_ACCESS'))
      .mockResolvedValue(settings({ behaviourCheck: true, whoCanUse: 'ADMINS' }));
    renderPage(<BehaviourAccessCard token="t" />, { role: 'ADMIN' });

    await userEvent.click(await screen.findByRole('switch', { name: 'Behaviour check: Off' }));
    expect(screen.getByRole('switch', { name: 'Let other users use it: Off' })).toBeEnabled();
    expect(screen.getByText('1 unsaved change(s)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save behaviour check' }));
    const dialog = await screen.findByRole('dialog', { name: 'Save these changes?' });
    expect(within(dialog).getByText('Turn the behaviour check on.')).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', { name: 'Confirm and save' });
    expect(confirm).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText(/Reason/), 'Trying it with admins');
    await userEvent.click(confirm);

    const code = await screen.findByRole('dialog', { name: /Verify it's you/ });
    // Six digits are checked as soon as they are typed.
    await userEvent.type(within(code).getByRole('textbox'), '123456');

    await waitFor(() => expect(behaviourCheckApi.updateBehaviourAccess).toHaveBeenLastCalledWith('t',
      { behaviourCheck: true, forUsers: false, action: 'RECORD', reason: 'Trying it with admins' }, 5));
    expect(await screen.findByText('Who can use it now: Admins only')).toBeInTheDocument();
    expect(screen.queryByText('1 unsaved change(s)')).not.toBeInTheDocument();
  });

  it('is read-only for "View security log" and shows counts, hiding small ones', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourAccess).mockResolvedValue(settings({
      behaviourCheck: true, forUsers: true, whoCanUse: 'EVERYONE_WHO_AGREES', canChange: false, verifyAvailable: false,
      counts: { agreed: 12, learning: null, ready: null, warnedLast7Days: 0 },
      weeks: [{ weekStart: '2026-12-21', warnings: 14, verifyAsked: null, verified: 0, failed: 0 }],
    }));
    renderPage(<BehaviourAccessCard token="t" />, { role: 'COACH' });
    expect(await screen.findByRole('switch', { name: 'Behaviour check: On' })).toBeDisabled();
    expect(screen.getByText('Who can use it now: Everyone who agrees')).toBeInTheDocument();
    expect(screen.getByText('Agreed: 12')).toBeInTheDocument();
    expect(screen.getByText('Still learning: fewer than 10')).toBeInTheDocument();
    expect(screen.getByText('Codes cannot be sent from this server, so a warning is only recorded.')).toBeInTheDocument();
    expect(screen.getByRole('table')).toHaveTextContent('14');
    expect(screen.queryByRole('button', { name: 'Save behaviour check' })).not.toBeInTheDocument();
  });

  it('shows a load error and describes every kind of change', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourAccess).mockRejectedValue(new Error('Only an admin can see or change the behaviour check.'));
    renderPage(<BehaviourAccessCard token="t" />, { role: 'ADMIN' });
    expect(await screen.findByText('Only an admin can see or change the behaviour check.')).toBeInTheDocument();

    const on = settings({ behaviourCheck: true, forUsers: true, action: 'ASK' });
    expect(describeBehaviourChanges(on, { behaviourCheck: false, forUsers: false, action: 'RECORD' })).toEqual([
      'Turn the behaviour check off for everyone. Nothing is measured, and nobody is signed out.',
      'Stop other users from using the behaviour check. Only Admins who agreed keep it.',
      'When it looks unusual, only record it.',
    ]);
    expect(describeBehaviourChanges(settings(), { behaviourCheck: false, forUsers: true, action: 'ASK' })).toEqual([
      'Let other users use the behaviour check, if they agree.',
      'When it looks unusual, ask the person to verify it is them.',
    ]);
    expect(countText(null)).toBe('fewer than 10');
    expect(countText(0)).toBe('0');
  });

  it('renders nothing without a token', () => {
    const { container } = renderPage(<BehaviourAccessCard token={null} />, { role: 'ADMIN' });
    expect(container.querySelector('#session-checks-heading')).toBeNull();
  });
});
