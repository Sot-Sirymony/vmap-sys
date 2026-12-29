import { aCoachSituation } from '../test/situation';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as aiCoachApi from '../api/aiCoachApi';
import * as cohortApi from '../api/cohortApi';
import * as followUpApi from '../api/followUpApi';
import * as streamlineApi from '../api/streamlineApi';
import { setCurrentLanguage } from '../i18n/translate';
import { aDream, aGoal, aStep, aTask } from '../test/builders';
import { renderPage } from '../test/render';
import type { CoachParticipantDetail } from '../types/vision';
import { CoachParticipantPage } from './CoachParticipantPage';
import { shortDate } from '../i18n/formatDate';

vi.mock('../api/aiApi');
vi.mock('../api/aiCoachApi');
vi.mock('../api/cohortApi');
vi.mock('../api/followUpApi');
vi.mock('../api/streamlineApi');

const detail = (overrides: Partial<CoachParticipantDetail> = {}): CoachParticipantDetail => ({
  summary: {
    userId: 11, fullName: 'Sok Chan', email: 'chan@example.com', cohortId: 1, cohortName: 'Spring 2027', lastActiveAt: '2026-11-01T08:00:00Z',
    daysInactive: 2, atRisk: false, riskReasons: [], riskCodes: [], lastCommentAt: null, neverStarted: false,
    joinedAt: '2026-09-01T00:00:00Z', journalsShared: false, aiConsent: true,
    metrics: { metrics: [
      { id: 'plan', label: 'A plan with dated steps', value: '3 of 4', target: '4', met: false },
      { id: 'review', label: 'Weekly reviews', value: '4 of 4', target: '4', met: true },
    ] },
  },
  dreams: [aDream({ id: 1, title: 'Open a bakery', status: 'ACTIVE' })],
  goals: [aGoal({ id: 2, dreamId: 1, title: 'Find a location', status: 'IN_PROGRESS' })],
  steps: [aStep({ id: 3, goalId: 2, title: 'Visit five shops', owner: 'Chan', targetDate: '2026-12-01', status: 'IN_PROGRESS' })],
  tasks: [aTask({ id: 4, stepId: 3, status: 'COMPLETED' }), aTask({ id: 5, stepId: 3, status: 'NOT_STARTED' })],
  journalsShared: false,
  fearEntries: null,
  attitudeCheckIns: null,
  comments: [{ id: 9, targetType: 'GOAL', targetId: 2, targetTitle: 'Find a location', body: 'Good progress on the shortlist.', createdAt: '2026-11-03T09:00:00Z', readAt: null }],
  pitch: null,
  ...overrides,
});

const open = () => renderPage(<CoachParticipantPage />, { role: 'COACH', route: '/coach/participants/11', path: '/coach/participants/:userId' });

describe('CoachParticipantPage (V9 FR-17; BR-14, D-6)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail());
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
    vi.mocked(aiCoachApi.getParticipantSummary).mockResolvedValue(null as never);
    vi.mocked(cohortApi.listCoachSharedReports).mockResolvedValue([]);
    vi.mocked(followUpApi.getCoachNextActions).mockResolvedValue({ followUps: [], obstaclesWithoutNextAction: 0, partnersWithoutNextAction: 0 } as never);
    vi.mocked(streamlineApi.listParticipantStreamlineReviews).mockResolvedValue([]);
    vi.mocked(streamlineApi.getParticipantStreamlineResults).mockResolvedValue({ completed: 0 } as never);
  });
  afterEach(() => setCurrentLanguage('en'));

  it('lists the reports the participant shared, linking to each, read-only (V19 RM-FR-50)', async () => {
    vi.mocked(cohortApi.listCoachSharedReports).mockResolvedValue([{ reportId: 4, code: 'R-002', name: 'October progress',
      scopeLabel: null, periodKind: 'LAST_MONTH', finalizedAt: '2026-11-01T09:00:00Z', sharedAt: '2026-11-02T09:00:00Z' }]);
    open();
    const card = await screen.findByRole('region', { name: 'Shared reports' });
    expect(await within(card).findByRole('link', { name: 'R-002 · October progress' })).toHaveAttribute('href', '/coach/participants/11/reports/4');
    expect(within(card).getByText(/All dreams · Final · figures fixed on/)).toBeInTheDocument();
  });

  it('names nothing shared in one line, and says why the list could not load (V104 FR-104-21, FR-104-22)', async () => {
    const { unmount } = open();
    expect(await screen.findByText('Nothing yet: next actions, shared reports, Streamline reviews, pitch, helpers')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Shared reports' })).not.toBeInTheDocument();
    unmount();
    vi.mocked(cohortApi.listCoachSharedReports).mockRejectedValue(new Error('Participant not found: 11'));
    open();
    expect(await screen.findByText(/The shared reports could not be loaded\. Participant not found: 11/)).toBeInTheDocument();
    vi.mocked(cohortApi.listCoachSharedReports).mockResolvedValue([]);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/Nothing yet: .*shared reports/)).toBeInTheDocument();
  });

  it('shows the participant’s objectives and plan, read-only', async () => {
    open();
    expect(await screen.findByRole('heading', { name: 'Sok Chan' })).toBeInTheDocument();
    expect(cohortApi.getCoachParticipant).toHaveBeenCalledWith('token', 11);
    expect(screen.getByText('Spring 2027 · chan@example.com')).toBeInTheDocument();
    expect(screen.getByText('○ A plan with dated steps: 3 of 4')).toBeInTheDocument();
    expect(screen.getByText('✓ Weekly reviews: 4 of 4')).toBeInTheDocument();

    const plan = screen.getByRole('region', { name: 'Plan' });
    expect(within(plan).getByText('Open a bakery')).toBeInTheDocument();
    expect(within(plan).getByText('Find a location')).toBeInTheDocument();
    expect(within(plan).getByText('Visit five shops')).toBeInTheDocument();
    expect(within(plan).getByText(/Chan · .*1 of 2 tasks done/)).toBeInTheDocument();
    // A coach may read, never change (D-6): the plan offers only comments.
    expect(within(plan).getAllByRole('button').map((button) => button.textContent)).toEqual(['Comment', 'Comment']);
    expect(within(plan).queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('keeps journals private unless the participant shares them', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({
      journalsShared: false,
      // Even if entries were sent, they are not shown while sharing is off.
      fearEntries: [{ id: 1, fear: 'Losing my savings', worstCase: 'Debt', likelihood: 'MEDIUM', firstTest: 'Sell at a market', archived: false, createdAt: '', updatedAt: '' }],
    }));
    open();
    expect(await screen.findByText(/Journals are private/)).toBeInTheDocument();
    expect(screen.queryByText(/Losing my savings/)).not.toBeInTheDocument();
  });

  it('shows the fear log and recent attitude check-ins, newest first, when journals are shared', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({
      journalsShared: true,
      fearEntries: [{ id: 1, fear: 'Losing my savings', worstCase: 'Debt', likelihood: 'MEDIUM', firstTest: 'Sell at a market', archived: false, createdAt: '', updatedAt: '' }],
      attitudeCheckIns: [
        { id: 1, checkInDate: '2026-11-05', score: 3 },
        { id: 2, checkInDate: '2026-11-06', score: 4, note: 'Found a shop' },
      ],
    }));
    open();
    await screen.findByText('Journals');
    const journals = screen.getByRole('region', { name: 'Journals' });
    expect(within(journals).getByText('Losing my savings · Medium · First test: Sell at a market')).toBeInTheDocument();
    const checkIns = within(journals).getAllByText(/ · \d of 5/).map((element) => element.textContent);
    expect(checkIns).toEqual([`${shortDate('2026-11-06')} · 4 of 5 · Found a shop`, `${shortDate('2026-11-05')} · 3 of 5`]);
  });

  it('says when shared journals are still empty', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({ journalsShared: true, fearEntries: [], attitudeCheckIns: [] }));
    open();
    expect(await screen.findByText('No fears written down yet.')).toBeInTheDocument();
    expect(screen.getByText('No check-ins yet.')).toBeInTheDocument();
  });

  it('warns when the participant has been inactive', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({ summary: { ...detail().summary, atRisk: true, daysInactive: 9 } }));
    open();
    expect(await screen.findByText('No change to steps or tasks for 9 days')).toBeInTheDocument();
  });

  it('sends a comment about one goal, which the participant will see', async () => {
    vi.mocked(cohortApi.addCoachComment).mockResolvedValue({ id: 10, targetType: 'GOAL', targetId: 2, targetTitle: 'Find a location',
      body: 'Try the market street too.', coachName: 'Coach Dara', createdAt: '2026-11-04T09:00:00Z', readAt: null });
    open();
    await screen.findByText('Good progress on the shortlist.');
    expect(screen.getByText('Not read yet')).toBeInTheDocument();
    const send = screen.getByRole('button', { name: 'Send comment' });
    expect(send).toBeDisabled();
    await userEvent.click(screen.getByRole('combobox', { name: 'About' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Goal: Find a location' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Comment' }), 'Try the market street too.');
    await userEvent.click(send);

    expect(cohortApi.addCoachComment).toHaveBeenCalledWith('token', 11, 'GOAL', 2, 'Try the market street too.');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(''));
    expect(screen.getByText(/Coach Dara/)).toBeInTheDocument();
    // AC-104-07: sending a comment does not open the participant again, so the security log stays true.
    expect(cohortApi.getCoachParticipant).toHaveBeenCalledTimes(1);
  });

  it('shows why a comment could not be sent', async () => {
    vi.mocked(cohortApi.addCoachComment).mockRejectedValue(new Error('You no longer coach this participant.'));
    open();
    await screen.findByText('Good progress on the shortlist.');
    await userEvent.type(screen.getByRole('textbox', { name: 'Comment' }), 'Hello');
    await userEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    expect(await screen.findByText('You no longer coach this participant.')).toBeInTheDocument();
  });

  it('drafts a comment with AI only when AI is on and the participant consented, and sends nothing by itself', async () => {
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
    vi.mocked(aiCoachApi.draftCoachFeedback).mockResolvedValue({ message: 'Well done on the shortlist.' });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Draft with AI' }));
    expect(aiCoachApi.draftCoachFeedback).toHaveBeenCalledWith('token', 11, 'GENERAL', null, 'en');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue('Well done on the shortlist.'));
    expect(screen.getByText(/Nothing is sent until you click Send comment/)).toBeInTheDocument();
    expect(cohortApi.addCoachComment).not.toHaveBeenCalled();
  });

  it('offers no AI draft without the participant’s AI consent', async () => {
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({ summary: { ...detail().summary, aiConsent: false } }));
    open();
    await screen.findByText('Good progress on the shortlist.');
    await waitFor(() => expect(aiApi.getAiStatus).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Draft with AI' })).not.toBeInTheDocument();
  });

  it('shows why an AI draft failed', async () => {
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
    vi.mocked(aiCoachApi.draftCoachFeedback).mockRejectedValue(new Error('AI help is temporarily unavailable.'));
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Draft with AI' }));
    expect(await screen.findByText('AI help is temporarily unavailable.')).toBeInTheDocument();
  });

  it('rates the participant’s saved pitch', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({
      pitch: { rows: [{ pitch: 'Fresh bread for every school.', practice: 'Told my sister', rating: '3' }], coachRating: null },
    }));
    vi.mocked(cohortApi.ratePitch).mockResolvedValue({ rows: [], coachRating: 4 });
    open();
    expect(await screen.findByText('Fresh bread for every school.')).toBeInTheDocument();
    expect(screen.getByText('Practised: Told my sister')).toBeInTheDocument();
    expect(screen.getByText('Their own rating: 3 of 5')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Your rating' }));
    await userEvent.click(await screen.findByRole('option', { name: '4 of 5' }));
    await userEvent.type(screen.getByLabelText('Feedback on clarity, benefit and the ask'), 'Say what the school gets.');
    await userEvent.click(screen.getByRole('button', { name: 'Save rating' }));
    expect(cohortApi.ratePitch).toHaveBeenCalledWith('token', 11, 4, 'Say what the school gets.');
  });

  it('shows an earlier rating, offers to update it, and shows why a rating failed', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({
      pitch: { rows: [{ pitch: 'Fresh bread.' }], coachRating: 2, coachFeedback: 'Too vague', coachRatedAt: '2026-11-02T10:00:00Z' },
    }));
    vi.mocked(cohortApi.ratePitch).mockRejectedValue(new Error('Rating must be 1 to 5'));
    open();
    expect(await screen.findByText(/You rated it 2 of 5/)).toBeInTheDocument();
    expect(screen.getByLabelText('Feedback on clarity, benefit and the ask')).toHaveValue('Too vague');
    await userEvent.click(screen.getByRole('button', { name: 'Update rating' }));
    expect(await screen.findByText('Rating must be 1 to 5')).toBeInTheDocument();
  });

  it('says when there is no plan or pitch yet', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({ dreams: [], goals: [], steps: [], tasks: [], comments: [] }));
    open();
    expect(await screen.findByText('No dreams yet.')).toBeInTheDocument();
    expect(await screen.findByText('Nothing yet: next actions, shared reports, Streamline reviews, pitch, helpers, comments')).toBeInTheDocument();
  });

  it('shows why the participant could not be loaded, for example one the coach does not coach', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockRejectedValue(new Error('Not found'));
    open();
    expect(await screen.findByText('This participant cannot be opened.')).toBeInTheDocument();
    expect(screen.queryByText('Not found')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Participant' })).toBeInTheDocument();
  });

  it('shows the read-only view in Khmer (COV-NFR-08)', async () => {
    setCurrentLanguage('km');
    open();
    await screen.findByRole('heading', { name: 'Sok Chan' });
    expect(screen.getByText(/កំណត់ហេតុ/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ផ្ញើមតិ' })).toBeInTheDocument();
  });

  it('shows which plans were built with the Dream Coach, and nothing else about it (V31 DC-FR-67)', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({ guidePlans: [{ dreamId: 1, finishedAt: '2026-11-20T09:00:00Z' }] }));
    open();
    expect(await screen.findByText(`Planned with the assistant on ${shortDate('2026-11-20')}`)).toBeInTheDocument();
  });

  const openInRound = () => renderPage(<CoachParticipantPage />, {
    role: 'COACH', path: '/coach/participants/:userId',
    route: { pathname: '/coach/participants/11', state: { round: { ids: [11, 12] } } } as never,
  });

  it('moves to the next participant in the list’s order, keeping each draft with its own person (V104 FR-104-13, FR-104-15)', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockImplementation(async (_token, id) =>
      detail({ summary: { ...detail().summary, userId: id, fullName: id === 11 ? 'Sok Chan' : 'Keo Lina' } }));
    openInRound();
    await screen.findByRole('heading', { name: 'Sok Chan' });
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Comment' }), 'For Chan only');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('heading', { name: 'Keo Lina' });
    expect(screen.getByText('2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('starts a comment from a step, and shows late and blocked steps alone (FR-104-17, FR-104-20)', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({
      steps: [aStep({ id: 3, goalId: 2, title: 'Visit five shops', status: 'BLOCKED' }),
        aStep({ id: 6, goalId: 2, title: 'Compare the rents', status: 'COMPLETED' })],
    }));
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Comment on Visit five shops' }));
    expect(screen.getByRole('combobox', { name: 'About' })).toHaveTextContent('Step: Visit five shops');
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveFocus();
    await userEvent.click(screen.getByRole('switch', { name: 'Late and blocked steps only' }));
    const plan = screen.getByRole('region', { name: 'Plan' });
    expect(within(plan).getByText('Visit five shops')).toBeInTheDocument();
    expect(within(plan).queryByText('Compare the rents')).not.toBeInTheDocument();
  });

  it('opens a shared situation only on a press, and says when the sharing stopped (V134 FR-134-34)', async () => {
    vi.mocked(cohortApi.getCoachParticipant).mockResolvedValue(detail({ situationShared: true }));
    vi.mocked(cohortApi.getCoachSituation).mockRejectedValueOnce(new Error('Situation not found.')).mockResolvedValueOnce(aCoachSituation());
    open();
    const card = within(await screen.findByRole('region', { name: 'Situation today' }));
    expect(cohortApi.getCoachSituation).not.toHaveBeenCalled();
    await userEvent.click(card.getByRole('button', { name: 'Open the situation' }));
    expect(await card.findByText('Situation not found.')).toBeInTheDocument();
    await userEvent.click(card.getByRole('button', { name: 'Open the situation' }));
    expect(cohortApi.getCoachSituation).toHaveBeenLastCalledWith('token', 11);
    expect(await card.findByText(/Clerk, Market/)).toBeInTheDocument();
    expect(card.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows no situation card while it is not shared', async () => {
    open();
    expect(await screen.findByRole('heading', { name: 'Sok Chan' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Situation today' })).not.toBeInTheDocument();
  });
});
