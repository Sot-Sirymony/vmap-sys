import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentLocation, renderPage } from '../test/render';
import type { StreamlineCandidate, StreamlineListItem } from '../types/streamline';

vi.mock('../api/streamlineApi');
// V30: the AI picks card asks for the AI status; answer it here instead of over the network.
vi.mock('../api/aiApi', () => ({
  getAiStatus: vi.fn().mockResolvedValue({ available: false, reason: 'NO_CONSENT', consentGiven: false, dailyLimit: 20, messagesLeftToday: 20 }),
}));

const api = await import('../api/streamlineApi');
const { StreamlineListPage, StreamlineStartPage } = await import('./StreamlineListPage');
const { StreamlineCard } = await import('../components/dashboard/StreamlineCard');
const { CoachStreamlineCard } = await import('../components/streamline/CoachStreamlineCard');

const reviews: StreamlineListItem[] = [
  { id: 4, code: 'SR-004', anchorType: 'GOAL', goalId: 3, stepId: null, anchorTitle: 'Save a deposit', status: 'COMPLETED', currentStage: 5,
    startedAt: '2026-11-10T00:00:00Z', completedAt: '2026-11-12T00:00:00Z', deleted: 5, addedBack: 1, stepsBefore: 9, stepsAfter: 4, tasksBefore: 30, tasksAfter: 20 },
  { id: 5, code: 'SR-005', anchorType: 'STEP', goalId: null, stepId: 8, anchorTitle: 'Compare loans', status: 'OPEN', currentStage: 2,
    startedAt: '2026-11-20T00:00:00Z', completedAt: null, deleted: 0, addedBack: 0, stepsBefore: 0, stepsAfter: 0, tasksBefore: 6, tasksAfter: 6 },
  { id: 6, code: 'SR-006', anchorType: 'STEP', goalId: null, stepId: 9, anchorTitle: 'Old idea', status: 'ABANDONED', currentStage: 3,
    startedAt: '2026-11-01T00:00:00Z', completedAt: null, deleted: 1, addedBack: 0, stepsBefore: 0, stepsAfter: 0, tasksBefore: 2, tasksAfter: 1 },
];

const candidates: StreamlineCandidate[] = [
  { anchorType: 'GOAL', anchorId: 3, code: 'G-003', title: 'Save a deposit', reason: 'MANY_STEPS', detail: '9 open steps' },
  { anchorType: 'STEP', anchorId: 8, code: 'S-008', title: 'Compare loans', reason: 'REPEATED_WORK', detail: '"Call the bank" done 4 times in 60 days' },
];

describe('StreamlineListPage (SR-FR-11)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(api.listStreamlineReviews).mockResolvedValue(reviews);
    vi.mocked(api.listStreamlineCandidates).mockResolvedValue(candidates);
    vi.mocked(api.listTaskRepeatRules).mockResolvedValue([]);
    vi.mocked(api.dismissStreamlineCandidates).mockResolvedValue([]);
    // V45 (FR-45-03): the results card; none completed long enough unless a test says so.
    vi.mocked(api.getStreamlineResults).mockResolvedValue({ completed: 0, withResult: 0, pending: 0, cut: 0, broughtBack: 0, netRemoved: 0,
      hoursRemoved: 0, faster: 0, slower: 0, same: 0, noData: 0 });
  });

  it('lists reviews with their stage or result, and suggestion cards', async () => {
    renderPage(<StreamlineListPage />);
    expect(await screen.findByText('Save a deposit', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Stage 2: Delete')).toBeInTheDocument();
    expect(screen.getByText('Abandoned')).toBeInTheDocument();
    expect(screen.getByText('Steps 9 → 4 · 5 cut · 1 brought back')).toBeInTheDocument();
    const cards = screen.getByRole('region', { name: 'Worth streamlining' });
    expect(within(cards).getByText(/Many open steps — 9 open steps/)).toBeInTheDocument();
  });

  it('starts a review from a suggestion and opens it', async () => {
    const user = userEvent.setup();
    vi.mocked(api.startStreamlineReview).mockResolvedValue({ id: 12 } as never);
    renderPage(<StreamlineListPage />, { path: '/streamline', route: '/streamline' });
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    await user.click(within(cards).getAllByRole('button', { name: 'Run a Streamline review' })[1]);
    // V45 (FR-45-01): the review records that it came from a suggestion card, and which rule.
    expect(api.startStreamlineReview).toHaveBeenCalledWith('token', { stepId: 8, origin: 'RULE', originRule: 'REPEATED_WORK' });
    // The page navigates once the start request resolves.
    await waitFor(() => expect(currentLocation()).toBe('/streamline/12'));
  });

  it('records a review started after the monthly review as such (V45 FR-45-01)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.startStreamlineReview).mockResolvedValue({ id: 13 } as never);
    renderPage(<StreamlineListPage />, { path: '/streamline', route: '/streamline?from=MONTHLY_REVIEW' });
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    await user.click(within(cards).getAllByRole('button', { name: 'Run a Streamline review' })[0]);
    expect(api.startStreamlineReview).toHaveBeenCalledWith('token', { goalId: 3, origin: 'MONTHLY_REVIEW' });
  });

  it('shows the results of completed reviews (V45 FR-45-03)', async () => {
    vi.mocked(api.getStreamlineResults).mockResolvedValue({ completed: 1, withResult: 1, pending: 0, cut: 5, broughtBack: 1, netRemoved: 4,
      hoursRemoved: 6, faster: 1, slower: 0, same: 0, noData: 0 });
    renderPage(<StreamlineListPage />);
    expect(await screen.findByRole('region', { name: 'Your Streamline results' })).toHaveTextContent('4 (5 cut, 1 brought back)');
    expect(screen.queryByRole('region', { name: 'Streamline report' })).not.toBeInTheDocument();
  });

  it('hides a dismissed suggestion, and says why a review could not start', async () => {
    const user = userEvent.setup();
    vi.mocked(api.startStreamlineReview).mockRejectedValue(new Error('This already has an open Streamline review. Finish or abandon it first.'));
    renderPage(<StreamlineListPage />);
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    await user.click(within(cards).getAllByRole('button', { name: 'Not now' })[0]);
    expect(within(cards).queryByText(/9 open steps/)).not.toBeInTheDocument();
    // V32 D-32-12: saved on the server with its rule, so it holds on every device.
    expect(api.dismissStreamlineCandidates).toHaveBeenCalledWith('token', [{ anchorType: 'GOAL', anchorId: 3, rule: 'MANY_STEPS' }]);
    await user.click(within(cards).getByRole('button', { name: 'Run a Streamline review' }));
    expect(await screen.findByText(/already has an open Streamline review/)).toBeInTheDocument();
  });


  it('moves dismissals kept in this browser to the server once, then forgets them (D-32-12)', async () => {
    localStorage.setItem('vms-streamline-dismissed', JSON.stringify({ 'GOAL-3': Date.now() }));
    renderPage(<StreamlineListPage />);

    await waitFor(() => expect(api.dismissStreamlineCandidates).toHaveBeenCalledWith('token', [{ anchorType: 'GOAL', anchorId: 3, rule: 'MANY_STEPS' }]));
    await waitFor(() => expect(localStorage.getItem('vms-streamline-dismissed')).toBeNull());
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    expect(within(cards).queryByText(/9 open steps/)).not.toBeInTheDocument();
    expect(within(cards).getByText(/Compare loans/)).toBeInTheDocument();
  });

  it('shows this week\'s suggestion on the Dashboard card when there is one (D-32-11)', async () => {
    const nudge: StreamlineCandidate = { anchorType: 'STEP', anchorId: 14, code: 'S-014', title: 'Write the report', reason: 'CYCLE_TIME_DOUBLED',
      detail: 'Tasks now take 6.5 days, up from 3.0 days' };
    renderPage(<StreamlineCard token="token" streamline={{ openReviews: 0, cutThisQuarter: 0, addedBackThisQuarter: 0, medianCycleDays: null,
      cycleTrend: [], nudge }} />);

    const region = await screen.findByRole('region', { name: "This week's suggestion" });
    expect(within(region).getByText(/Taking twice as long as before — Tasks now take 6.5 days, up from 3.0 days/)).toBeInTheDocument();
    expect(within(region).queryByText(/9 open steps/)).not.toBeInTheDocument();
  });
  it('shows an empty state with no reviews', async () => {
    vi.mocked(api.listStreamlineReviews).mockResolvedValue([]);
    vi.mocked(api.listStreamlineCandidates).mockResolvedValue([]);
    renderPage(<StreamlineListPage />);
    expect(await screen.findByText(/No Streamline reviews yet/)).toBeInTheDocument();
  });

  it('shows the error when reviews cannot load', async () => {
    vi.mocked(api.listStreamlineReviews).mockRejectedValue(new Error('Could not load reviews.'));
    renderPage(<StreamlineListPage />);
    expect(await screen.findByText('Could not load reviews.')).toBeInTheDocument();
  });
});

describe('StreamlineStartPage (SR-FR-01)', () => {
  it('starts a review of the goal in the address and opens it', async () => {
    vi.mocked(api.startStreamlineReview).mockResolvedValue({ id: 21 } as never);
    renderPage(<StreamlineStartPage />, { route: '/streamline/new?goalId=3&from=PLAN', path: '/streamline/new' });
    await vi.waitFor(() => expect(currentLocation()).toBe('/streamline/21'));
    expect(api.startStreamlineReview).toHaveBeenCalledWith('token', { goalId: 3, origin: 'PLAN', originRule: undefined });
  });

  it('keeps the rule of a suggestion card, and records an unknown start as Other (V45 FR-45-01)', async () => {
    vi.mocked(api.startStreamlineReview).mockResolvedValue({ id: 22 } as never);
    const { unmount } = renderPage(<StreamlineStartPage />, { route: '/streamline/new?stepId=8&from=RULE&rule=MANY_TASKS', path: '/streamline/new' });
    await vi.waitFor(() => expect(api.startStreamlineReview).toHaveBeenCalledWith('token', { stepId: 8, origin: 'RULE', originRule: 'MANY_TASKS' }));
    unmount();
    renderPage(<StreamlineStartPage />, { route: '/streamline/new?stepId=8&from=SOMEWHERE', path: '/streamline/new' });
    await vi.waitFor(() => expect(api.startStreamlineReview).toHaveBeenLastCalledWith('token', { stepId: 8, origin: 'OTHER', originRule: undefined }));
  });

  it('explains why it could not start, with a way back to all reviews', async () => {
    const user = userEvent.setup();
    vi.mocked(api.startStreamlineReview).mockRejectedValue(new Error('This step has no open tasks to streamline yet.'));
    renderPage(<StreamlineStartPage />, { route: '/streamline/new?stepId=8', path: '/streamline/new' });
    expect(await screen.findByText('This step has no open tasks to streamline yet.')).toBeInTheDocument();
    expect(api.startStreamlineReview).toHaveBeenCalledWith('token', { stepId: 8, origin: 'OTHER', originRule: undefined });
    await user.click(screen.getByRole('button', { name: 'All reviews' }));
    expect(currentLocation()).toBe('/streamline');
  });
});

describe('StreamlineCard (SR-FR-13)', () => {
  it('shows the quarter counts, the median, a table of weeks and one suggestion', async () => {
    const user = userEvent.setup();
    vi.mocked(api.listStreamlineCandidates).mockResolvedValue(candidates);
    renderPage(<StreamlineCard token="token" streamline={{
      openReviews: 1, cutThisQuarter: 6, addedBackThisQuarter: 1, medianCycleDays: 3.5,
      cycleTrend: [{ weekEnd: '2026-11-17', medianDays: null, tasks: 1 }, { weekEnd: '2026-11-24', medianDays: 3.5, tasks: 4 }],
    }} />);
    expect(screen.getByText('Cut this quarter').nextSibling).toHaveTextContent('6');
    expect(screen.getByText('Median days, start to done').nextSibling).toHaveTextContent('3.5 days');
    expect(await screen.findAllByRole('button', { name: 'Run a Streamline review' })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /View as table/ }));
    expect(screen.getByRole('table')).toHaveTextContent('Tasks finished');
  });

  it('renders nothing when the dashboard has no Streamline figures', () => {
    vi.mocked(api.listStreamlineCandidates).mockResolvedValue([]);
    const { container } = renderPage(<StreamlineCard token="token" streamline={null} />);
    expect(container.textContent).not.toContain('Streamline');
  });
});

describe('CoachStreamlineCard (D-27-10)', () => {
  it('lists the participant’s reviews with read-only links', async () => {
    vi.mocked(api.listParticipantStreamlineReviews).mockResolvedValue(reviews);
    renderPage(<CoachStreamlineCard token="token" userId={7} />);
    const link = await screen.findByRole('link', { name: 'Save a deposit' });
    expect(link).toHaveAttribute('href', '/coach/participants/7/streamline/4');
    expect(screen.getByText(/Stage 2: Delete/)).toBeInTheDocument();
  });
});
