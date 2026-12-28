import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentLocation, renderPage } from '../test/render';
import type { StreamlineCandidate, StreamlineListItem } from '../types/streamline';

vi.mock('../api/streamlineApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
// V30: the AI picks card asks for the AI status; answer it here instead of over the network.
vi.mock('../api/aiApi', () => ({
  getAiStatus: vi.fn().mockResolvedValue({ available: false, reason: 'NO_CONSENT', consentGiven: false, dailyLimit: 20, messagesLeftToday: 20 }),
}));

const api = await import('../api/streamlineApi');
const goalApi = await import('../api/goalApi');
const stepApi = await import('../api/stepApi');
const { ApiError } = await import('../api/apiClient');
const { StreamlineListPage, StreamlineStartPage } = await import('./StreamlineListPage');
const { StreamlineCard } = await import('../components/dashboard/StreamlineCard');
const { CoachStreamlineCard } = await import('../components/streamline/CoachStreamlineCard');

const reviews: StreamlineListItem[] = [
  { id: 4, code: 'SR-004', anchorType: 'GOAL', goalId: 3, stepId: null, anchorTitle: 'Save a deposit', status: 'COMPLETED', currentStage: 5,
    startedAt: '2026-11-10T00:00:00Z', completedAt: '2026-11-12T00:00:00Z', deleted: 5, addedBack: 1, stepsBefore: 9, stepsAfter: 4, tasksBefore: 30, tasksAfter: 20 },
  { id: 5, code: 'SR-005', anchorType: 'STEP', goalId: null, stepId: 8, anchorTitle: 'Compare loans', status: 'OPEN', currentStage: 2,
    startedAt: '2026-11-20T00:00:00Z', completedAt: null, deleted: 0, addedBack: 0, stepsBefore: 0, stepsAfter: 0, tasksBefore: 6, tasksAfter: 6, stageLeft: 3 },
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

  it('puts open reviews first as Continue cards, then past reviews, and suggestion cards (V46 FR-46-01)', async () => {
    renderPage(<StreamlineListPage />);
    expect(await screen.findByText('Save a deposit', { selector: 'p' })).toBeInTheDocument();
    // AC-46-01: "Stage 2 of 5: Delete · 3 left", one click to continue.
    const card = screen.getByTestId('continue-card');
    expect(card).toHaveTextContent('Compare loans');
    expect(card).toHaveTextContent('Stage 2 of 5: Delete · 3 left');
    expect(within(card).getByRole('link', { name: 'Continue' })).toHaveAttribute('href', '/streamline/5');
    // V78 (FR-78-08): the first Continue is the one solid button; suggestions use outline buttons.
    expect(within(card).getByRole('link', { name: 'Continue' })).toHaveClass('MuiButton-contained');
    const past = screen.getByRole('region', { name: 'Past reviews' });
    expect(within(past).getByText('Completed')).toBeInTheDocument();
    expect(within(past).getByText('Stopped')).toBeInTheDocument();
    expect(within(past).queryByText('Compare loans')).not.toBeInTheDocument();
    expect(screen.getByText('Steps 9 → 4 · 5 cut · 1 brought back')).toBeInTheDocument();
    const cards = screen.getByRole('region', { name: 'Worth streamlining' });
    expect(within(cards).getByText(/Many open steps — 9 open steps/)).toBeInTheDocument();
    for (const button of within(cards).getAllByRole('button', { name: 'Run a Streamline review' })) {
      expect(button).toHaveClass('MuiButton-outlined');
    }
  });

  it('gives only the first open review the solid Continue button (FR-78-08)', async () => {
    vi.mocked(api.listStreamlineReviews).mockResolvedValue([
      ...reviews,
      { ...reviews[1], id: 7, code: 'SR-007', stepId: 10, anchorTitle: 'Pick a bank' },
    ]);
    renderPage(<StreamlineListPage />);
    const [first, second] = await screen.findAllByTestId('continue-card');
    expect(within(first).getByRole('link', { name: 'Continue' })).toHaveClass('MuiButton-contained');
    expect(within(second).getByRole('link', { name: 'Continue' })).toHaveClass('MuiButton-outlined');
    expect(within(second).getByRole('link', { name: 'Continue' })).toHaveAttribute('href', '/streamline/7');
  });

  it('opens the start preview from a suggestion, keeping its rule; nothing starts yet (V46 FR-46-02)', async () => {
    const user = userEvent.setup();
    renderPage(<StreamlineListPage />, { path: '/streamline', route: '/streamline' });
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    await user.click(within(cards).getAllByRole('button', { name: 'Run a Streamline review' })[1]);
    await waitFor(() => expect(currentLocation()).toBe('/streamline/new?stepId=8&from=RULE&rule=REPEATED_WORK'));
    expect(api.startStreamlineReview).not.toHaveBeenCalled();
  });

  it('hides a suggestion on Not now, says for how long, and takes it back (V113 FR-113-25)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.undoStreamlineDismissals).mockReset().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(undefined as never);
    renderPage(<StreamlineListPage />);
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    await user.click(within(cards).getAllByRole('button', { name: 'Not now' })[0]);
    expect(await screen.findByText('Hidden for 90 days.')).toBeInTheDocument();
    expect(within(cards).queryByText(/Save a deposit/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    // It could not be taken back, so it stays hidden and the page says so.
    expect(await screen.findByText('Offline')).toBeInTheDocument();
    expect(within(cards).queryByText(/Save a deposit/)).not.toBeInTheDocument();

    await user.click(within(cards).getByRole('button', { name: 'Not now' }));
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    const again = await screen.findByRole('region', { name: 'Worth streamlining' });
    expect(await within(again).findByText(/Compare loans/)).toBeInTheDocument();
    expect(api.undoStreamlineDismissals).toHaveBeenLastCalledWith('token', [{ anchorType: 'STEP', anchorId: 8, rule: 'REPEATED_WORK' }]);
  });

  it('brings a suggestion back when Not now was not saved, and says when the list could not load (V113 FR-113-23, FR-113-25)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.listStreamlineCandidates).mockRejectedValueOnce(new Error('Down')).mockResolvedValue(candidates);
    vi.mocked(api.dismissStreamlineCandidates).mockRejectedValueOnce(new Error('Offline'));
    renderPage(<StreamlineListPage />);
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    await user.click(within(cards).getAllByRole('button', { name: 'Not now' })[0]);
    expect(await screen.findByText('Offline')).toBeInTheDocument();
    expect(within(cards).getByText(/Save a deposit/)).toBeInTheDocument();
  });

  it('records a preview opened after the monthly review as such (V45 FR-45-01)', async () => {
    const user = userEvent.setup();
    renderPage(<StreamlineListPage />, { path: '/streamline', route: '/streamline?from=MONTHLY_REVIEW' });
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    await user.click(within(cards).getAllByRole('button', { name: 'Run a Streamline review' })[0]);
    await waitFor(() => expect(currentLocation()).toBe('/streamline/new?goalId=3&from=MONTHLY_REVIEW'));
  });

  it('chooses a goal or step from the page and opens its preview (V46 FR-46-18)', async () => {
    const user = userEvent.setup();
    vi.mocked(goalApi.listGoals).mockResolvedValue([
      { id: 3, code: 'G-003', title: 'Save a deposit', status: 'IN_PROGRESS', archived: false },
      { id: 4, code: 'G-004', title: 'Finished goal', status: 'COMPLETED', archived: false },
    ] as never);
    vi.mocked(stepApi.listSteps).mockResolvedValue([{ id: 8, code: 'S-008', title: 'Compare loans', status: 'NOT_STARTED', archived: false }] as never);
    renderPage(<StreamlineListPage />, { path: '/streamline', route: '/streamline' });
    await user.click(await screen.findByRole('button', { name: 'Choose a goal or step' }));
    const list = await screen.findByRole('list', { name: 'Open goals and steps' });
    expect(within(list).queryByText('Finished goal')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Search by title or code'), 'loans');
    expect(within(list).queryByText('Save a deposit')).not.toBeInTheDocument();
    await user.click(within(list).getByRole('button', { name: /Compare loans/ }));
    await waitFor(() => expect(currentLocation()).toBe('/streamline/new?stepId=8&from=OTHER'));
  });

  it('shows the results of completed reviews (V45 FR-45-03)', async () => {
    vi.mocked(api.getStreamlineResults).mockResolvedValue({ completed: 1, withResult: 1, pending: 0, cut: 5, broughtBack: 1, netRemoved: 4,
      hoursRemoved: 6, faster: 1, slower: 0, same: 0, noData: 0 });
    renderPage(<StreamlineListPage />);
    expect(await screen.findByRole('region', { name: 'Your Streamline results' })).toHaveTextContent('4 (5 cut, 1 brought back)');
    expect(screen.queryByRole('region', { name: 'Streamline report' })).not.toBeInTheDocument();
  });

  it('hides a dismissed suggestion', async () => {
    const user = userEvent.setup();
    renderPage(<StreamlineListPage />);
    const cards = await screen.findByRole('region', { name: 'Worth streamlining' });
    await user.click(within(cards).getAllByRole('button', { name: 'Not now' })[0]);
    expect(within(cards).queryByText(/9 open steps/)).not.toBeInTheDocument();
    // V32 D-32-12: saved on the server with its rule, so it holds on every device.
    expect(api.dismissStreamlineCandidates).toHaveBeenCalledWith('token', [{ anchorType: 'GOAL', anchorId: 3, rule: 'MANY_STEPS' }]);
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
    // FR-46-18: the empty state offers a start instead of sending the user away.
    expect(screen.getAllByRole('button', { name: 'Choose a goal or step' }).length).toBeGreaterThan(0);
  });

  it('shows the error when reviews cannot load', async () => {
    vi.mocked(api.listStreamlineReviews).mockRejectedValue(new Error('Could not load reviews.'));
    renderPage(<StreamlineListPage />);
    expect(await screen.findByText('Could not load reviews.')).toBeInTheDocument();
  });
});

describe('StreamlineStartPage (SR-FR-01, V46 FR-46-02 and FR-46-03)', () => {
  const preview = { anchorType: 'GOAL' as const, anchorId: 3, anchorCode: 'G-003', anchorTitle: 'Save a deposit', steps: 6, tasks: 24,
    estimatedHours: 40, minutes: 20, openReviewId: null, startable: true, reason: null };

  it('previews the goal, then starts the review only when Start review is pressed (AC-46-02)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.previewStreamlineReview).mockResolvedValue(preview);
    vi.mocked(api.startStreamlineReview).mockResolvedValue({ id: 21 } as never);
    renderPage(<StreamlineStartPage />, { route: '/streamline/new?goalId=3&from=PLAN', path: '/streamline/new' });
    const panel = await screen.findByTestId('streamline-preview');
    expect(panel).toHaveTextContent('Save a deposit');
    expect(panel).toHaveTextContent('6');
    expect(panel).toHaveTextContent('24');
    expect(panel).toHaveTextContent('About 20 minutes');
    expect(api.startStreamlineReview).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Start review' }));
    await vi.waitFor(() => expect(currentLocation()).toBe('/streamline/21'));
    expect(api.startStreamlineReview).toHaveBeenCalledWith('token', { goalId: 3, stepId: undefined, origin: 'PLAN', originRule: undefined, boilItDown: false });
  });

  it('keeps the rule of a suggestion card, and records an unknown start as Other (V45 FR-45-01)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.previewStreamlineReview).mockResolvedValue({ ...preview, anchorType: 'STEP', anchorId: 8 });
    vi.mocked(api.startStreamlineReview).mockResolvedValue({ id: 22 } as never);
    const { unmount } = renderPage(<StreamlineStartPage />, { route: '/streamline/new?stepId=8&from=RULE&rule=MANY_TASKS', path: '/streamline/new' });
    await user.click(await screen.findByRole('button', { name: 'Start review' }));
    expect(api.startStreamlineReview).toHaveBeenCalledWith('token', { goalId: undefined, stepId: 8, origin: 'RULE', originRule: 'MANY_TASKS', boilItDown: false });
    unmount();
    renderPage(<StreamlineStartPage />, { route: '/streamline/new?stepId=8&from=SOMEWHERE', path: '/streamline/new' });
    await user.click(await screen.findByRole('button', { name: 'Start review' }));
    expect(api.startStreamlineReview).toHaveBeenLastCalledWith('token', { goalId: undefined, stepId: 8, origin: 'OTHER', originRule: undefined, boilItDown: false });
  });

  it('offers Continue review when one is already open (AC-46-03)', async () => {
    const user = userEvent.setup();
    vi.mocked(api.previewStreamlineReview).mockResolvedValue({ ...preview, openReviewId: 9, startable: false });
    renderPage(<StreamlineStartPage />, { route: '/streamline/new?goalId=3&from=PLAN', path: '/streamline/new' });
    await user.click(await screen.findByRole('button', { name: 'Continue review' }));
    expect(currentLocation()).toBe('/streamline/9');
    expect(screen.queryByRole('button', { name: 'Start review' })).not.toBeInTheDocument();
  });

  it('turns a refused start into Continue review when another tab opened one first', async () => {
    const user = userEvent.setup();
    vi.mocked(api.previewStreamlineReview).mockResolvedValue(preview);
    vi.mocked(api.startStreamlineReview).mockRejectedValue(new ApiError('This already has an open Streamline review.', 400, 'STREAMLINE_REVIEW_OPEN', undefined, undefined, 31));
    renderPage(<StreamlineStartPage />, { route: '/streamline/new?goalId=3', path: '/streamline/new' });
    await user.click(await screen.findByRole('button', { name: 'Start review' }));
    await user.click(await screen.findByRole('button', { name: 'Continue review' }));
    expect(currentLocation()).toBe('/streamline/31');
  });

  it('explains why it cannot start, and Not now goes to all reviews when opened directly', async () => {
    const user = userEvent.setup();
    vi.mocked(api.previewStreamlineReview).mockResolvedValue({ ...preview, steps: 0, tasks: 0, minutes: 0, startable: false,
      reason: 'This step has no open tasks to streamline yet.' });
    renderPage(<StreamlineStartPage />, { route: '/streamline/new?stepId=8', path: '/streamline/new' });
    expect(await screen.findByText('This step has no open tasks to streamline yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start review' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Not now' }));
    expect(currentLocation()).toBe('/streamline');
  });

  it('shows a failed start and a missing anchor', async () => {
    const user = userEvent.setup();
    vi.mocked(api.previewStreamlineReview).mockResolvedValue(preview);
    vi.mocked(api.startStreamlineReview).mockRejectedValue(new Error('Could not start the review.'));
    const { unmount } = renderPage(<StreamlineStartPage />, { route: '/streamline/new?goalId=3', path: '/streamline/new' });
    await user.click(await screen.findByRole('button', { name: 'Start review' }));
    expect(await screen.findByText('Could not start the review.')).toBeInTheDocument();
    unmount();
    vi.mocked(api.previewStreamlineReview).mockRejectedValue(new Error('Goal not found: 99'));
    const second = renderPage(<StreamlineStartPage />, { route: '/streamline/new?goalId=99', path: '/streamline/new' });
    expect(await screen.findByText('Goal not found: 99')).toBeInTheDocument();
    second.unmount();
    renderPage(<StreamlineStartPage />, { route: '/streamline/new', path: '/streamline/new' });
    expect(screen.getByText('Choose a goal or a step to streamline (one, not both).')).toBeInTheDocument();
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
    expect(screen.getByText('Usual days, start to done').nextSibling).toHaveTextContent('3.5 days');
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
