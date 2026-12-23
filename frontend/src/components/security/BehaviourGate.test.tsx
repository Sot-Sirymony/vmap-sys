import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BEHAVIOUR_CHECK_REQUIRED } from '../../api/apiClient';
import * as behaviourCheckApi from '../../api/behaviourCheckApi';
import { renderPage } from '../../test/render';
import type { BehaviourStatus } from '../../types/behaviourCheck';
import { BehaviourGate } from './BehaviourGate';

vi.mock('../../api/behaviourCheckApi');
vi.mock('../step-up/StepUpDialog', () => ({
  StepUpDialog: ({ action, onVerified, onCancel }: { action: string; onVerified: (id: number) => void; onCancel: () => void }) => (
    <div role="dialog" aria-label={`Code for ${action}`}>
      <button type="button" onClick={() => onVerified(42)}>Right code</button>
      <button type="button" onClick={onCancel}>Cancel code</button>
    </div>
  ),
}));

const status = (extra: Partial<BehaviourStatus> = {}): BehaviourStatus => ({
  visible: true, available: true, state: 'READY', learningPercent: 100, pausedUntil: null, collect: false,
  sessionLearns: true, verifyRequired: false, textVersion: '92.0.0-1', ...extra,
});

/** V92 (FR-92-33 to FR-92-38, NFR-92-07): "Is it still you?". */
describe('BehaviourGate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(behaviourCheckApi.getBehaviourStatus).mockResolvedValue(status());
    vi.mocked(behaviourCheckApi.verifyBehaviourCheck).mockResolvedValue(status());
    vi.mocked(behaviourCheckApi.pauseBehaviourCheck).mockResolvedValue(status({ state: 'PAUSED' }));
  });

  it('shows nothing while it only records', async () => {
    renderPage(<BehaviourGate />);
    await waitFor(() => expect(behaviourCheckApi.getBehaviourStatus).toHaveBeenCalledWith('token'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('asks, verifies with the BEHAVIOUR_CHECK code, and can stop asking for 7 days', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourStatus).mockResolvedValue(status({ verifyRequired: true }));
    renderPage(<BehaviourGate />);

    expect(await screen.findByRole('dialog', { name: 'Is it still you?' })).toHaveTextContent(
      'Your typing looks different from usual. This can happen. Please verify to go on.');
    await userEvent.click(screen.getByRole('button', { name: "Verify it's you" }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel code' }));
    await userEvent.click(screen.getByRole('button', { name: "Verify it's you" }));
    expect(screen.getByRole('dialog', { name: 'Code for BEHAVIOUR_CHECK' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Right code' }));

    expect(behaviourCheckApi.verifyBehaviourCheck).toHaveBeenCalledWith('token', 42);
    expect(await screen.findByRole('dialog', { name: 'Thank you' })).toHaveTextContent('Your unsaved work is still here.');
    await userEvent.click(screen.getByRole('button', { name: 'This was me, stop asking' }));
    expect(behaviourCheckApi.pauseBehaviourCheck).toHaveBeenCalledWith('token');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opens when the server holds a call, says when verifying failed, and can go on after', async () => {
    vi.mocked(behaviourCheckApi.verifyBehaviourCheck).mockRejectedValueOnce(new Error('no'));
    renderPage(<BehaviourGate />);
    await waitFor(() => expect(behaviourCheckApi.getBehaviourStatus).toHaveBeenCalled());

    window.dispatchEvent(new Event(BEHAVIOUR_CHECK_REQUIRED));
    await screen.findByRole('dialog', { name: 'Is it still you?' });
    await userEvent.click(screen.getByRole('button', { name: "Verify it's you" }));
    await userEvent.click(screen.getByRole('button', { name: 'Right code' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That did not work. Please try again.');

    await userEvent.click(screen.getByRole('button', { name: "Verify it's you" }));
    await userEvent.click(screen.getByRole('button', { name: 'Right code' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Go on' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('signs out from the request', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourStatus).mockResolvedValue(status({ verifyRequired: true }));
    const logout = vi.fn();
    renderPage(<BehaviourGate />, { auth: { logout } });
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(logout).toHaveBeenCalled();
  });
});
