import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as behaviourCheckApi from '../../api/behaviourCheckApi';
import { renderPage } from '../../test/render';
import type { BehaviourStatus } from '../../types/behaviourCheck';
import { BEHAVIOUR_CONSENT_POINTS, BehaviourCheckCard, behaviourStateText } from './BehaviourCheckCard';

vi.mock('../../api/behaviourCheckApi');

const status = (extra: Partial<BehaviourStatus> = {}): BehaviourStatus => ({
  visible: true,
  available: true,
  state: 'OFF',
  learningPercent: 0,
  pausedUntil: null,
  collect: false,
  sessionLearns: false,
  verifyRequired: false,
  textVersion: '92.0.0-1',
  ...extra,
});

/** V92 (FR-92-14 to FR-92-19): a person's own behaviour check on Settings, Security. */
describe('BehaviourCheckCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(behaviourCheckApi.getBehaviourStatus).mockResolvedValue(status());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows nothing to people the switches do not allow', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourStatus).mockResolvedValue(status({ visible: false, available: false }));
    renderPage(<BehaviourCheckCard token="t" />);
    await vi.waitFor(() => expect(behaviourCheckApi.getBehaviourStatus).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { name: 'Behaviour check' })).not.toBeInTheDocument();
  });

  it('asks for agreement only after the five points, with nothing ticked, and "Not now" changes nothing', async () => {
    vi.mocked(behaviourCheckApi.agreeToBehaviourCheck).mockResolvedValue(status({ state: 'LEARNING', collect: true, sessionLearns: true }));
    renderPage(<BehaviourCheckCard token="t" />);
    expect(await screen.findByTestId('behaviour-state')).toHaveTextContent('Off');
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Read and turn on' }));
    const consent = screen.getByRole('group', { name: 'Before you turn it on' });
    expect(within(consent).getAllByRole('listitem')).toHaveLength(BEHAVIOUR_CONSENT_POINTS.length);
    await userEvent.click(within(consent).getByRole('button', { name: 'Not now' }));
    expect(behaviourCheckApi.agreeToBehaviourCheck).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Read and turn on' }));
    await userEvent.click(screen.getByRole('button', { name: 'I agree, turn it on' }));
    expect(behaviourCheckApi.agreeToBehaviourCheck).toHaveBeenCalledWith('t');
    expect(await screen.findByTestId('behaviour-state')).toHaveTextContent('Learning (0%)');
  });

  it('pauses, starts again, and turns off with deletion after a confirmation', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourStatus).mockResolvedValue(status({ state: 'READY', collect: true, sessionLearns: true }));
    vi.mocked(behaviourCheckApi.pauseBehaviourCheck).mockResolvedValue(status({ state: 'PAUSED', pausedUntil: '2026-12-30T08:00:00Z' }));
    vi.mocked(behaviourCheckApi.restartBehaviourCheck).mockResolvedValue(status({ state: 'LEARNING', learningPercent: 0, collect: true }));
    vi.mocked(behaviourCheckApi.withdrawBehaviourCheck).mockResolvedValue(status());
    renderPage(<BehaviourCheckCard token="t" />);

    expect(await screen.findByTestId('behaviour-state')).toHaveTextContent('Ready');
    await userEvent.click(screen.getByRole('button', { name: 'Pause for 7 days' }));
    expect(await screen.findByTestId('behaviour-state')).toHaveTextContent(/Paused until/);
    expect(screen.queryByRole('button', { name: 'Pause for 7 days' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Start learning again' }));
    expect(await screen.findByText(/This session does not teach your usual rhythm yet/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Turn off and delete my data' }));
    const dialog = screen.getByRole('dialog', { name: 'Turn off and delete your data?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(behaviourCheckApi.withdrawBehaviourCheck).toHaveBeenCalledWith('t');
    expect(await screen.findByTestId('behaviour-state')).toHaveTextContent('Off');
  });

  it('lets a person whose check was turned off delete what is saved, and shows errors', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourStatus).mockResolvedValue(status({ available: false, state: 'OFF' }));
    vi.mocked(behaviourCheckApi.withdrawBehaviourCheck).mockRejectedValue(new Error('Something broke.'));
    renderPage(<BehaviourCheckCard token="t" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete my saved data' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Something broke.')).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
  });

  it('says it works on a computer when there is no mouse', async () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
    renderPage(<BehaviourCheckCard token="t" />);
    expect(await screen.findByText('This works on a computer with a keyboard.')).toBeInTheDocument();
  });

  it('shows a load error', async () => {
    vi.mocked(behaviourCheckApi.getBehaviourStatus).mockRejectedValue(new Error('Could not reach the server.'));
    renderPage(<BehaviourCheckCard token="t" />);
    expect(await screen.findByText('Could not reach the server.')).toBeInTheDocument();
  });

  it('names every state', () => {
    expect(behaviourStateText(status({ state: 'TURNED_OFF_BY_ADMIN' }))).toBe('Turned off by your administrator');
    expect(behaviourStateText(status({ state: 'PAUSED' }))).toBe('Paused');
    expect(behaviourStateText(status({ state: 'LEARNING', learningPercent: 40 }))).toBe('Learning (40%)');
  });
});
