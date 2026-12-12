import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { currentLocation, renderPage } from '../test/render';
import type { StreamlineItem, StreamlineReview, StreamlineStage } from '../types/streamline';

vi.mock('../api/streamlineApi');
vi.mock('../api/partnerApi', () => ({ listPartners: vi.fn().mockResolvedValue({ content: [] }) }));
vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn() }));

const api = await import('../api/streamlineApi');
const { ApiError } = await import('../api/apiClient');
const { getAiStatus } = await import('../api/aiApi');
const { StreamlineReviewPage } = await import('./StreamlineReviewPage');

function item(overrides: Partial<StreamlineItem>): StreamlineItem {
  return {
    id: 1, kind: 'TASK', stepId: null, taskId: 11, parentStepId: 5, code: 'T-001', title: 'Search PubMed', status: 'NOT_STARTED',
    archived: false, estimatedHours: 2, requirementOwner: null, requirementSource: null, partnerId: null, whyNeeded: null, verdict: null,
    decision: null, mergeIntoItemId: null, keepReason: null, simplified: false, simplifyNote: null, speedLevers: [], automation: null,
    delegatePartnerId: null, archivedWithParent: false, archivedAt: null, restoredAt: null, cycleTimeDays: null, waitingDays: 0,
    blockedDays: 0, repeatCandidate: false, repeatRuleId: null, ...overrides,
  };
}

function stages(currentStage: number, left: number[] = [1, 2, 3]): StreamlineStage[] {
  return [1, 2, 3, 4, 5].map((number) => ({
    number, state: number < currentStage ? 'DONE' as const : 'PENDING' as const, reason: null, unlocked: number <= currentStage,
    handled: 3 - left.length, total: 3, required: number <= 2, left,
  }));
}

function review(overrides: Partial<StreamlineReview> = {}): StreamlineReview {
  const currentStage = overrides.currentStage ?? 1;
  return {
    id: 9, code: 'SR-001', anchorType: 'GOAL', goalId: 3, stepId: null, anchorCode: 'G-001', anchorTitle: 'Prepare a concept note',
    status: 'OPEN', currentStage, stages: stages(currentStage),
    baselineCycleDays: null, targetCycleDays: null, currentCycleDays: null, waitingDays: 0, blockedDays: 0,
    startedAt: '2026-11-24T00:00:00Z', completedAt: null,
    items: [
      item({ id: 1, kind: 'STEP', stepId: 5, taskId: null, parentStepId: null, code: 'S-001', title: 'Search literature' }),
      item({ id: 2, code: 'T-001', title: 'Search PubMed' }),
      item({ id: 3, code: 'T-002', title: 'Search Google Scholar', taskId: 12 }),
    ],
    summary: {
      deleted: 0, kept: 0, merged: 0, addedBack: 0, stepsBefore: 1, stepsAfter: 1, tasksBefore: 2, tasksAfter: 2, hoursBefore: 4, hoursAfter: 4,
      cycleBefore: null, cycleTarget: null, cycleNow: null, repeating: 0, reminders: 0, delegated: 0, addBackHint: false,
    },
    cancellable: false,
    hasCompletedReview: true,
    ...overrides,
  };
}

function renderReview() {
  return renderPage(<StreamlineReviewPage />, { route: '/streamline/9', path: '/streamline/:id' });
}

describe('StreamlineReviewPage, V46 (BRD 46)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.mocked(getAiStatus).mockResolvedValue({ available: false, reason: 'NO_CONSENT', consentGiven: false, dailyLimit: 20, messagesLeftToday: 20 });
    vi.mocked(api.getSavedStreamlineSuggestions).mockResolvedValue(null);
    vi.mocked(api.listStreamlineBatches).mockResolvedValue([]);
    vi.mocked(api.getStreamlineDrafts).mockResolvedValue({ stages: [], canDraftAll: true, unavailableReason: null });
    vi.mocked(api.listStreamlineCandidates).mockResolvedValue([]);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('counts what is left and, when Done is refused, shows only that with the reason by the button (AC-46-06, AC-46-07)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review({ stages: stages(1, [2, 3]) }));
    vi.mocked(api.completeStreamlineStage).mockRejectedValue(new ApiError('Answer who asked for it and whether it is needed for: T-001, T-002.', 400));
    renderReview();

    expect(await screen.findByTestId('stage-progress')).toHaveTextContent('1 of 3 answered');
    await user.click(screen.getByRole('button', { name: 'Done, next stage' }));
    expect(await screen.findByTestId('done-refused')).toHaveTextContent('T-001, T-002');
    expect(screen.getByRole('switch', { name: "Show what's left" })).toBeChecked();
    expect(screen.queryByTestId('question-S-001')).not.toBeInTheDocument();
    expect(screen.getByTestId('question-T-001')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('question-T-001')).toHaveFocus());
    expect(screen.getByRole('heading', { name: 'Stage 1: Question' })).toBeInTheDocument();
  });

  it('shows a failed save on its row, keeps the page status honest and tries again (AC-46-08)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review());
    vi.mocked(api.updateStreamlineItem)
      .mockRejectedValueOnce(new Error('The server could not save this.'))
      .mockResolvedValueOnce(review());
    renderReview();

    const row = await screen.findByTestId('question-T-001');
    await user.click(within(row).getByRole('button', { name: 'Needed' }));
    expect(await within(row).findByText('The server could not save this.')).toBeInTheDocument();
    expect(screen.getByTestId('save-status')).toHaveTextContent('Some changes were not saved');
    await user.click(within(row).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByTestId('save-status')).toHaveTextContent('All changes saved'));
    expect(api.updateStreamlineItem).toHaveBeenCalledTimes(2);
    expect(within(row).queryByText('The server could not save this.')).not.toBeInTheDocument();
  });

  it('leads stage 1 with the verdict and asks for a name only when a person is needed (FR-46-07, FR-46-08)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review({ items: [
      item({ id: 2, code: 'T-001', requirementSource: 'SELF', requirementOwner: 'Sophea Chan', verdict: 'NEEDED' }),
      item({ id: 3, code: 'T-002', requirementSource: 'PARTNER', requirementOwner: null }),
    ] }));
    vi.mocked(api.updateStreamlineItem).mockResolvedValue(review());
    renderReview();

    const mine = await screen.findByTestId('question-T-001');
    expect(within(mine).queryByLabelText("Person's name")).not.toBeInTheDocument();
    expect(within(mine).getByText('Saved as Sophea Chan')).toBeInTheDocument();
    const partner = screen.getByTestId('question-T-002');
    expect(within(partner).getByLabelText("Person's name")).toBeInTheDocument();
    expect(within(partner).getByLabelText('This is a role, not a person')).toBeInTheDocument();
    // The reason sits under Add a reason.
    expect(within(partner).queryByLabelText('Why is it needed?')).not.toBeInTheDocument();
    await user.click(within(partner).getByRole('button', { name: 'Add a reason for T-002' }));
    expect(within(partner).getByLabelText('Why is it needed?')).toBeInTheDocument();
    // Bulk: Myself needs no name field.
    const bulk = screen.getByRole('group', { name: 'Answer several at once' });
    expect(within(bulk).queryByLabelText("Person's name")).not.toBeInTheDocument();
  });

  it('cancels an untouched review and goes back to the list (AC-46-04)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review({ cancellable: true }));
    vi.mocked(api.cancelStreamlineReview).mockResolvedValue(review({ status: 'CANCELLED' }));
    renderReview();

    expect(await screen.findByRole('button', { name: 'Cancel this review' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Stop this review' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel this review' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel this review' }));
    expect(api.cancelStreamlineReview).toHaveBeenCalledWith('token', 9);
    await waitFor(() => expect(currentLocation()).toBe('/streamline'));
  });

  it('offers Stop this review once something changed (AC-46-05)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review());
    vi.mocked(api.abandonStreamlineReview).mockResolvedValue(review({ status: 'ABANDONED' }));
    renderReview();

    await user.click(await screen.findByRole('button', { name: 'Stop this review' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Stop this review' }));
    expect(api.abandonStreamlineReview).toHaveBeenCalledWith('token', 9);
    expect(screen.queryByRole('button', { name: 'Cancel this review' })).not.toBeInTheDocument();
  });

  it('closes the tips for a returning user and reassures a first-time one (FR-46-11, FR-46-19)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review());
    const { unmount } = renderReview();
    const tips = await screen.findByRole('button', { name: 'Tips' });
    expect(tips).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('streamline-reassurance')).not.toBeInTheDocument();
    await user.click(tips);
    expect(screen.getByText("Who asked for this? If the answer is 'I'm not sure', start here.")).toBeVisible();
    unmount();

    vi.mocked(api.getStreamlineReview).mockResolvedValue(review({ hasCompletedReview: false }));
    renderReview();
    expect(await screen.findByTestId('streamline-reassurance')).toHaveTextContent('Your answers are saved as you go.');
    expect(screen.getByRole('button', { name: 'Hide tips' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('offers Skip this stage with an editable reason when stage 4 has nothing to measure (AC-46-14)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review({ currentStage: 4 }));
    renderReview();

    expect(await screen.findByText(/nothing to measure/)).toBeInTheDocument();
    expect(screen.getByText('Usual days from start to done')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Skip this stage' }));
    expect(screen.getByLabelText(/Reason/)).toHaveValue('Not enough finished tasks to measure yet');
  });

  it('shows a skipped stage as Skipped, never Not needed (AC-46-12)', async () => {
    const skipped = review({ currentStage: 2 });
    skipped.stages[0] = { ...skipped.stages[0], state: 'NOT_NEEDED', reason: 'Asked last week' };
    vi.mocked(api.getStreamlineReview).mockResolvedValue(skipped);
    renderReview();
    expect(await screen.findByRole('tab', { name: /Question.*Skipped/ })).toBeInTheDocument();
  });

  it('finishes with the summary, the way back and Streamline another; the stages sit behind a button (AC-46-15)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review({
      status: 'COMPLETED', currentStage: 5, completedAt: '2026-11-24T10:00:00Z',
      stages: stages(6).map((entry) => ({ ...entry, unlocked: true, state: 'DONE' as const })),
    }));
    vi.mocked(api.listStreamlineCandidates).mockResolvedValue([
      { anchorType: 'STEP', anchorId: 8, code: 'S-008', title: 'Compare loans', reason: 'MANY_TASKS', detail: '12 open tasks' },
    ]);
    renderReview();

    const actions = await screen.findByTestId('finish-actions');
    expect(within(actions).getByRole('link', { name: 'Open the goal' })).toHaveAttribute('href', '/goals/3');
    expect(within(actions).getByRole('link', { name: 'See all reviews' })).toHaveAttribute('href', '/streamline');
    expect(screen.queryByRole('tab', { name: /Question/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'See what you did in each stage' }));
    expect(screen.getByRole('tab', { name: /Question/ })).toBeInTheDocument();
    await user.click(await within(actions).findByRole('button', { name: 'Streamline another: Compare loans' }));
    expect(currentLocation()).toBe('/streamline/new?stepId=8&from=RULE&rule=MANY_TASKS');
  });

  it('links back to the goal or step it came from (FR-46-16)', async () => {
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review({ anchorType: 'STEP', goalId: null, stepId: 5, anchorCode: 'S-005', anchorTitle: 'Search literature' }));
    renderReview();
    expect(await screen.findByTestId('streamline-anchor-link')).toHaveAttribute('href', '/steps/5');
    expect(screen.getByTestId('streamline-anchor-link')).toHaveTextContent('Step S-005: Search literature');
  });

  it('shows "Stage 1 of 5" with previous and next on a phone, and says Locked (AC-46-16)', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width:599.95px'), media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    vi.mocked(api.getStreamlineReview).mockResolvedValue(review({ currentStage: 2 }));
    renderReview();

    const nav = await screen.findByTestId('phone-stages');
    expect(nav).toHaveTextContent('Stage 2 of 5: Delete');
    expect(within(nav).getByRole('button', { name: 'Next: Locked' })).toBeDisabled();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    await user.click(within(nav).getByRole('button', { name: 'Previous' }));
    expect(nav).toHaveTextContent('Stage 1 of 5: Question');
    await user.click(within(nav).getByRole('button', { name: 'All stages' }));
    expect(screen.getByRole('menuitem', { name: /Stage 3: Simplify · Locked/ })).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('menuitem', { name: /Stage 2: Delete/ }));
    expect(nav).toHaveTextContent('Stage 2 of 5: Delete');
  });

  it('shows a coach the progress counts but no Cancel, Skip, Done or save status (AC-46-19)', async () => {
    vi.mocked(api.getParticipantStreamlineReview).mockResolvedValue(review({ cancellable: true }));
    renderPage(<StreamlineReviewPage coach />, { role: 'COACH', route: '/coach/participants/7/streamline/9', path: '/coach/participants/:userId/streamline/:reviewId' });
    expect(await screen.findByTestId('stage-progress')).toHaveTextContent('0 of 3 answered');
    for (const name of ['Cancel this review', 'Stop this review', 'Skip this stage…', 'Done, next stage']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
    expect(screen.queryByTestId('save-status')).not.toBeInTheDocument();
    expect(screen.queryByTestId('streamline-anchor-link')).not.toBeInTheDocument();
  });
});
