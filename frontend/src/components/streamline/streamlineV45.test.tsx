import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import type { StreamlineItem, StreamlineReport, StreamlineResults, StreamlineReview, StreamlineSuggestion } from '../../types/streamline';
import { DeleteStage, QuestionStage, needsNamedOwner, type StageActions } from './StreamlineStages';
import { StreamlineReportCard } from './StreamlineReportCard';
import { StreamlineResultsCard } from './StreamlineResultsCard';

vi.mock('../../api/streamlineApi');
const streamlineApi = await import('../../api/streamlineApi');
const { draftIsUnnamed } = await import('./StreamlineSuggestionsPanel');

function item(overrides: Partial<StreamlineItem>): StreamlineItem {
  return {
    id: 2, kind: 'TASK', stepId: null, taskId: 11, parentStepId: 5, code: 'T-001', title: 'Weekly report', status: 'NOT_STARTED',
    archived: false, estimatedHours: 2, requirementOwner: 'Me', requirementSource: 'SELF', partnerId: null, whyNeeded: null,
    verdict: 'NEEDED', decision: 'KEEP', mergeIntoItemId: null, keepReason: null, simplified: false, simplifyNote: null, speedLevers: [],
    automation: null, delegatePartnerId: null, archivedWithParent: false, archivedAt: null, restoredAt: null, cycleTimeDays: 3.5,
    waitingDays: 1, blockedDays: 0, repeatCandidate: false, repeatRuleId: null, ownerUnnamed: false, ...overrides,
  };
}

function review(items: StreamlineItem[]): StreamlineReview {
  return {
    id: 9, code: 'SR-001', anchorType: 'STEP', goalId: null, stepId: 5, anchorCode: 'S-001', anchorTitle: 'Reporting', status: 'OPEN',
    currentStage: 1, stages: [1, 2, 3, 4, 5].map((number) => ({ number, state: 'PENDING' as const, reason: null, unlocked: true })),
    baselineCycleDays: 4, targetCycleDays: null, currentCycleDays: 3.5, waitingDays: 1, blockedDays: 0, startedAt: '2026-11-24T00:00:00Z',
    completedAt: null, items,
    summary: { deleted: 0, kept: 1, merged: 0, addedBack: 0, stepsBefore: 1, stepsAfter: 1, tasksBefore: 2, tasksAfter: 2, hoursBefore: 4,
      hoursAfter: 3, cycleBefore: 4, cycleTarget: null, cycleNow: 3.5, repeating: 0, reminders: 0, delegated: 0, addBackHint: false },
  };
}

function actions(): StageActions {
  return {
    updateItem: vi.fn(), bulkQuestion: vi.fn(), deleteItem: vi.fn(), restoreItem: vi.fn(), mergeItem: vi.fn(), simplify: vi.fn(),
    setTarget: vi.fn(), repeat: vi.fn(),
  };
}

function results(overrides: Partial<StreamlineResults> = {}): StreamlineResults {
  return { completed: 3, withResult: 2, pending: 1, cut: 7, broughtBack: 1, netRemoved: 6, hoursRemoved: 9, faster: 1, slower: 0, same: 1, noData: 0, ...overrides };
}

function report(overrides: Partial<StreamlineReport> = {}): StreamlineReport {
  return {
    days: 90, users: 12, started: 20, completed: 14, abandoned: 2,
    origins: [
      { key: 'PLAN', users: 8, count: 11, completed: 9, hidden: false },
      { key: 'NUDGE', users: null, count: null, completed: null, hidden: true },
    ],
    stages: [{ key: '1', users: 12, count: 20, completed: null, hidden: false }],
    resultsHidden: false, reviewsWithResult: 10, netRemoved: 31, hoursRemoved: 40, faster: 6, slower: 1, noData: 3,
    methodHidden: true, itemsQuestioned: null, itemsNamed: null, reviewsWithHint: null, ...overrides,
  };
}

beforeEach(() => {
  vi.mocked(streamlineApi.getStreamlineResults).mockResolvedValue(results());
  vi.mocked(streamlineApi.getParticipantStreamlineResults).mockResolvedValue(results({ pending: 0 }));
  vi.mocked(streamlineApi.getStreamlineReport).mockResolvedValue(report());
});

describe('Streamline results card, V45 (FR-45-03, FR-45-04)', () => {
  it("shows the user's own results and says which ones can still change", async () => {
    renderPage(<StreamlineResultsCard token="token" />);
    const card = await screen.findByRole('region', { name: 'Your Streamline results' });
    expect(card).toHaveTextContent('6 (7 cut, 1 brought back)');
    expect(card).toHaveTextContent('Estimated hours removed');
    expect(card).toHaveTextContent('1 faster · 0 slower · 1 the same · 0 not enough data');
    expect(within(card).getByRole('alert')).toHaveTextContent('1 of these reviews finished less than 90 days ago');
    expect(card).not.toHaveTextContent('time saved');
  });

  it("loads a coach's participant through the coach endpoint", async () => {
    renderPage(<StreamlineResultsCard token="token" participantId={42} />);
    const card = await screen.findByRole('region', { name: 'Streamline results' });
    expect(streamlineApi.getParticipantStreamlineResults).toHaveBeenCalledWith('token', 42);
    expect(streamlineApi.getStreamlineResults).not.toHaveBeenCalled();
    expect(within(card).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows nothing before a review is completed, or when loading fails', async () => {
    vi.mocked(streamlineApi.getStreamlineResults).mockResolvedValueOnce(results({ completed: 0 }));
    const { unmount } = renderPage(<StreamlineResultsCard token="token" />);
    await waitFor(() => expect(streamlineApi.getStreamlineResults).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Your Streamline results' })).not.toBeInTheDocument();
    unmount();

    vi.mocked(streamlineApi.getStreamlineResults).mockRejectedValueOnce(new Error('down'));
    renderPage(<StreamlineResultsCard token="token" />);
    await waitFor(() => expect(streamlineApi.getStreamlineResults).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('region', { name: 'Your Streamline results' })).not.toBeInTheDocument();
  });
});

describe('Streamline report card, V45 (FR-45-05)', () => {
  it('shows time to finish and refused completions for five users or more (V46 AC-46-17)', async () => {
    vi.mocked(streamlineApi.getStreamlineReport).mockResolvedValue(report({ cancelled: 4, medianDaysToFinish: 2.5, refusedPerCompleted: 0.4 }));
    renderPage(<StreamlineReportCard token="token" />);
    const card = await screen.findByRole('region', { name: 'Streamline report' });
    await waitFor(() => expect(card).toHaveTextContent('4 cancelled before anything changed'));
    expect(within(card).getByTestId('report-ux')).toHaveTextContent('Usual time from start to finish: 2.5 days. "Done, next stage" refused 0.4 times per completed review.');
  });

  it('shows counts, hides small groups and changes period', async () => {
    const user = userEvent.setup();
    renderPage(<StreamlineReportCard token="token" />);
    const card = await screen.findByRole('region', { name: 'Streamline report' });
    await waitFor(() => expect(card).toHaveTextContent('20 reviews started by 12 users: 14 completed, 2 stopped.'));
    // V46 (FR-46-20): cancelled apart, and time to finish hidden for fewer than 5 users.
    expect(card).toHaveTextContent('0 cancelled before anything changed');
    expect(within(card).getByTestId('report-ux')).toHaveTextContent('Fewer than 5 users completed a review in this period.');
    const origins = within(card).getByRole('table', { name: 'Where reviews were started' });
    const plan = within(origins).getByRole('row', { name: /Goal or step menu/ });
    expect(within(plan).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['8', '11', '9']);
    expect(within(origins).getByRole('row', { name: /This week's suggestion/ })).toHaveTextContent('Fewer than 5 users');
    expect(within(card).getByRole('table', { name: 'How far reviews got' })).toHaveTextContent('Stage 1: Question');
    expect(card).toHaveTextContent('10 reviews: 31 items removed');
    expect(card).toHaveTextContent('Fewer than 5 users answered stage 1 or completed a review in this period.');
    expect(streamlineApi.getStreamlineReport).toHaveBeenCalledWith('token', 90);

    await user.click(within(card).getByRole('combobox', { name: 'Period' }));
    await user.click(screen.getByRole('option', { name: 'Last 365 days' }));
    await waitFor(() => expect(streamlineApi.getStreamlineReport).toHaveBeenCalledWith('token', 365));
  });

  it('shows the method figures and hides results when a group is small', async () => {
    vi.mocked(streamlineApi.getStreamlineReport).mockResolvedValue(report({
      resultsHidden: true, methodHidden: false, itemsQuestioned: 40, itemsNamed: 31, reviewsWithHint: 4,
    }));
    renderPage(<StreamlineReportCard token="token" />);
    const card = await screen.findByRole('region', { name: 'Streamline report' });
    await waitFor(() => expect(card).toHaveTextContent('31 of 40 questioned items have a named owner. 4 completed reviews'));
    expect(card).toHaveTextContent('Fewer than 5 users have a 90-day result in this period.');
  });

  it('shows a plain message when the report cannot load', async () => {
    vi.mocked(streamlineApi.getStreamlineReport).mockRejectedValue(new Error('Forbidden'));
    renderPage(<StreamlineReportCard token="token" />);
    expect(await screen.findByText('Forbidden')).toBeInTheDocument();
  });
});

describe('Streamline named owner, V45 (BR-45-03, FR-45-06..08)', () => {
  it('needs a named person only for a partner, mentor, coach or organisation', () => {
    expect(needsNamedOwner('PARTNER')).toBe(true);
    expect(needsNamedOwner('SELF')).toBe(false);
    expect(needsNamedOwner('NOT_SURE')).toBe(false);
    expect(needsNamedOwner(null)).toBe(false);
  });

  it('stage 1 asks for a person and lets the user mark a role as unnamed', async () => {
    const user = userEvent.setup();
    const act = actions();
    const partner = item({ id: 3, code: 'T-002', requirementSource: 'PARTNER', requirementOwner: 'Finance team' });
    renderPage(<QuestionStage review={review([item({}), partner])} readOnly={false} actions={act} partners={[]} />);

    const row = screen.getByTestId('question-T-002');
    expect(within(row).getByLabelText("Person's name")).toHaveValue('Finance team');
    await user.click(within(row).getByLabelText('This is a role, not a person'));
    expect(act.updateItem).toHaveBeenCalledWith(3, { ownerUnnamed: true });
    expect(within(screen.getByTestId('question-T-001')).queryByLabelText('This is a role, not a person')).not.toBeInTheDocument();
  });

  it('stage 1 shows the Unnamed marker and its hint', () => {
    const partner = item({ id: 3, code: 'T-002', requirementSource: 'PARTNER', requirementOwner: 'Finance team', ownerUnnamed: true });
    renderPage(<QuestionStage review={review([partner])} readOnly={false} actions={actions()} partners={[]} />);
    expect(screen.getByTestId('unnamed-T-002')).toHaveTextContent('Unnamed owner');
    expect(screen.getByText('Name needed: a role or organisation is not a person')).toBeInTheDocument();
  });

  it('stage 2 lists unnamed owners with the Not sure items, after Not needed', () => {
    const needed = item({ id: 1, code: 'T-001', verdict: 'NEEDED' });
    const unnamed = item({ id: 2, code: 'T-002', verdict: 'NEEDED', requirementSource: 'PARTNER', ownerUnnamed: true });
    const notNeeded = item({ id: 3, code: 'T-003', verdict: 'NOT_NEEDED' });
    renderPage(<DeleteStage review={review([needed, unnamed, notNeeded])} readOnly={false} actions={actions()} partners={[]} />);
    const order = screen.getAllByTestId(/^delete-/).map((row) => row.getAttribute('data-testid'));
    expect(order).toEqual(['delete-T-003', 'delete-T-002', 'delete-T-001']);
    expect(screen.getByTestId('unnamed-T-002')).toBeInTheDocument();
  });

  it('an AI draft applied as it is, for a partner, is saved as unnamed; a typed name clears it', () => {
    const card: StreamlineSuggestion = {
      itemId: 2, code: 'T-001', title: 'Weekly report', action: 'ANSWER', detail: '', reason: '', targetItemId: null, verdict: null,
      lever: null, cadence: null, requirementSource: 'PARTNER', requirementOwner: 'Finance lead', whyNeeded: 'Budget sign-off',
    };
    expect(draftIsUnnamed(card, {})).toBe(true);
    expect(draftIsUnnamed(card, { requirementOwner: 'Sokha' })).toBe(false);
    expect(draftIsUnnamed(card, { requirementSource: 'SELF' })).toBe(false);
    expect(draftIsUnnamed({ ...card, requirementOwner: '' }, {})).toBe(false);
  });
});
