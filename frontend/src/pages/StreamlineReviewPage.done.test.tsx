import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '../test/render';
import type { StreamlineItem, StreamlineReview } from '../types/streamline';

vi.mock('../api/streamlineApi');
vi.mock('../api/partnerApi', () => ({ listPartners: vi.fn().mockResolvedValue({ content: [] }) }));
vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn() }));

const api = await import('../api/streamlineApi');
const { getAiStatus } = await import('../api/aiApi');
const { StreamlineReviewPage } = await import('./StreamlineReviewPage');

function item(id: number, code: string): StreamlineItem {
  return {
    id, kind: 'TASK', stepId: null, taskId: 10 + id, parentStepId: 5, code, title: `Task ${id}`, status: 'NOT_STARTED',
    archived: false, estimatedHours: 2, requirementOwner: null, requirementSource: 'SELF', partnerId: null, whyNeeded: null, verdict: null,
    decision: null, mergeIntoItemId: null, keepReason: null, simplified: false, simplifyNote: null, speedLevers: [], automation: null,
    delegatePartnerId: null, archivedWithParent: false, archivedAt: null, restoredAt: null, cycleTimeDays: null, waitingDays: 0,
    blockedDays: 0, repeatCandidate: false, repeatRuleId: null,
  };
}

function review(currentStage: number, left: number[]): StreamlineReview {
  return {
    id: 9, code: 'SR-001', anchorType: 'GOAL', goalId: 3, stepId: null, anchorCode: 'G-001', anchorTitle: 'Prepare a concept note',
    status: 'OPEN', currentStage,
    stages: [1, 2, 3, 4, 5].map((number) => ({
      number, state: number < currentStage ? 'DONE' as const : 'PENDING' as const, reason: null, unlocked: number <= currentStage,
      handled: 2 - left.length, total: 2, required: number <= 2, left,
    })),
    baselineCycleDays: null, targetCycleDays: null, currentCycleDays: null, waitingDays: 0, blockedDays: 0,
    startedAt: '2026-11-24T00:00:00Z', completedAt: null, items: [item(1, 'T-001'), item(2, 'T-002')],
    summary: {
      deleted: 0, kept: 0, merged: 0, addedBack: 0, stepsBefore: 1, stepsAfter: 1, tasksBefore: 2, tasksAfter: 2, hoursBefore: 4, hoursAfter: 4,
      cycleBefore: null, cycleTarget: null, cycleNow: null, repeating: 0, reminders: 0, delegated: 0, addBackHint: false,
    },
    cancellable: false, hasCompletedReview: true,
  };
}

/** A save the test finishes when it wants to. */
function held() {
  let resolve!: (value: StreamlineReview) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<StreamlineReview>((ok, fail) => { resolve = ok; reject = fail; });
  return { promise, resolve, reject };
}

const doneButton = () => screen.getByRole('button', { name: 'Done, next stage' });

describe('Streamline: Done while answers are saving', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    vi.mocked(getAiStatus).mockResolvedValue({ available: false, reason: 'NO_CONSENT', consentGiven: false, dailyLimit: 20, messagesLeftToday: 20 });
    vi.mocked(api.getSavedStreamlineSuggestions).mockResolvedValue(null);
    vi.mocked(api.listStreamlineBatches).mockResolvedValue([]);
    vi.mocked(api.getStreamlineDrafts).mockResolvedValue({ stages: [], canDraftAll: true, unavailableReason: null });
    vi.mocked(api.listStreamlineCandidates).mockResolvedValue([]);
    vi.mocked(api.completeStreamlineStage).mockResolvedValue(review(2, []));
  });

  async function openAndAnswer(save: Promise<StreamlineReview>) {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review(1, [1]));
    vi.mocked(api.updateStreamlineItem).mockReturnValue(save);
    renderPage(<StreamlineReviewPage />, { route: '/streamline/9', path: '/streamline/:id' });
    await user.click(within(await screen.findByTestId('question-T-001')).getByRole('button', { name: 'Needed' }));
    return user;
  }

  it('waits for the answer to be saved, then moves on, once', async () => {
    const save = held();
    const user = await openAndAnswer(save.promise);
    await user.click(doneButton());
    await user.click(doneButton());
    expect(doneButton()).toHaveAttribute('aria-disabled', 'true');
    expect(api.completeStreamlineStage).not.toHaveBeenCalled();

    await act(async () => save.resolve(review(1, [])));
    expect(await screen.findByRole('heading', { name: 'Stage 2: Delete' })).toBeInTheDocument();
    expect(api.completeStreamlineStage).toHaveBeenCalledTimes(1);
    expect(doneButton()).toHaveAttribute('aria-disabled', 'false');
  });

  it('stays on the stage when the save fails, and Done can be pressed again', async () => {
    const save = held();
    const user = await openAndAnswer(save.promise);
    await user.click(doneButton());
    await act(async () => save.reject(new Error('The server could not save this.')));

    expect(await screen.findByText('The server could not save this.')).toBeInTheDocument();
    expect(api.completeStreamlineStage).not.toHaveBeenCalled();
    await user.click(doneButton());
    await waitFor(() => expect(api.completeStreamlineStage).toHaveBeenCalledTimes(1));
  });

  it('waits for a delete too', async () => {
    const user = userEvent.setup();
    const save = held();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review(2, [1]));
    vi.mocked(api.deleteStreamlineItem).mockReturnValue(save.promise);
    vi.mocked(api.completeStreamlineStage).mockResolvedValue(review(3, []));
    renderPage(<StreamlineReviewPage />, { route: '/streamline/9', path: '/streamline/:id' });
    await screen.findByRole('heading', { name: 'Stage 2: Delete' });
    await user.click(screen.getAllByRole('button', { name: /^Delete/ })[0]);
    await waitFor(() => expect(api.deleteStreamlineItem).toHaveBeenCalled());
    expect(screen.getByTestId('save-status')).toHaveTextContent('Saving…');
    await user.click(doneButton());
    expect(api.completeStreamlineStage).not.toHaveBeenCalled();

    await act(async () => save.resolve(review(2, [])));
    expect(await screen.findByRole('heading', { name: 'Stage 3: Simplify' })).toBeInTheDocument();
  });
});
