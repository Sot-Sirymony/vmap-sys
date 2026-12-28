import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as behaviourCheckApi from '../../api/behaviourCheckApi';
import { renderPage } from '../../test/render';
import type { BehaviourAccess } from '../../types/behaviourCheck';
import { BehaviourAccessCard, countText, describeBehaviourChanges, useBehaviourAccess } from './BehaviourAccessCard';

vi.mock('../../api/behaviourCheckApi');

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

function Card() {
  return <BehaviourAccessCard access={useBehaviourAccess('t')} />;
}

/** V92 (FR-92-01 to FR-92-08, FR-92-39): the behaviour check on the Security access page. */
describe('BehaviourAccessCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(behaviourCheckApi.getBehaviourAccess).mockResolvedValue(settings());
  });

  it('starts with both switches off, switch 2 greyed out, and only recording', async () => {
    renderPage(<Card />, { role: 'ADMIN' });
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
    renderPage(<Card />, { role: 'ADMIN' });
    await userEvent.click(await screen.findByRole('radio', { name: 'Ask to verify' }));
    expect(screen.getByText(/Waiting for the 4-week test/)).toBeInTheDocument();
  });

  it('is read-only for "View security log" and shows counts, hiding small ones', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourAccess).mockResolvedValue(settings({
      behaviourCheck: true, forUsers: true, whoCanUse: 'EVERYONE_WHO_AGREES', canChange: false, verifyAvailable: false,
      counts: { agreed: 12, learning: null, ready: null, warnedLast7Days: 0 },
      weeks: [{ weekStart: '2026-12-21', warnings: 14, verifyAsked: null, verified: 0, failed: 0 }],
    }));
    renderPage(<Card />, { role: 'COACH' });
    expect(await screen.findByRole('switch', { name: 'Behaviour check: On' })).toBeDisabled();
    expect(screen.getByText('Who can use it now: Everyone who agrees')).toBeInTheDocument();
    expect(screen.getByText('Agreed: 12')).toBeInTheDocument();
    expect(screen.getByText('Still learning: fewer than 10')).toBeInTheDocument();
    expect(screen.getByText('Codes cannot be sent from this server, so a warning is only recorded.')).toBeInTheDocument();
    expect(screen.getByRole('table')).toHaveTextContent('14');
    expect(screen.queryByText('Waits for Save')).not.toBeInTheDocument();
  });

  it('shows a load error and describes every kind of change', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourAccess).mockRejectedValue(new Error('Only an admin can see or change the behaviour check.'));
    renderPage(<Card />, { role: 'ADMIN' });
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
});
