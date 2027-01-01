import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as helperApi from '../api/helperApi';
import * as partnerApi from '../api/partnerApi';
import * as taskApi from '../api/taskApi';
import { GapsByGoalPanel } from '../components/growth/GapsByGoalPanel';
import { WeeklySummaryPanel } from '../components/growth/WeeklySummaryPanel';
import { StageHistoryCard } from '../components/partners/StageHistoryCard';
import { PlannedWeekField, thisMonday } from '../components/tasks/PlannedWeekField';
import { WeekPlanView } from '../components/tasks/WeekPlanView';
import { resetHideWisdom } from '../hooks/useHideWisdom';
import { aGoal, aPartner } from '../test/builders';
import { renderPage } from '../test/render';
import type { GoalGap, ProfileTake, WeeklySummary } from '../types/growth';
import type { Helper, WeekPlan, WeekPlanTask } from '../types/vision';
import { addDays } from '../utils/growthContent';
import { GrowthMetricsPage } from './GrowthMetricsPage';
import { retakeComparison } from './ProfileAssessmentPage';
import { pinToday } from '../test/pinnedDay';

vi.mock('../api/goalApi');
vi.mock('../api/growthApi');
vi.mock('../api/helperApi');
vi.mock('../api/partnerApi');
vi.mock('../api/taskApi');

function page<T>(content: T[]) {
  return { content, totalElements: content.length, totalPages: 1, number: 0, size: 200 } as never;
}

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

beforeEach(() => {
  vi.clearAllMocks();
  resetHideWisdom();
  vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: false });
});

pinToday('2026-12-30T09:00:00');

describe('Planned week field (V68 GM-FR-02)', () => {
  function Harness({ dueDate }: { dueDate?: string }) {
    const [value, setValue] = useState('');
    return <PlannedWeekField value={value} dueDate={dueDate} onChange={setValue} />;
  }

  it('hints at the due date week, and saves any picked day as its Monday (AC-68-04, AC-68-06)', async () => {
    renderPage(<Harness dueDate="2026-12-23" />);
    expect(screen.getByText('Uses the due date: Week of 2026-12-21')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Pick a week…' }));
    fireEvent.change(screen.getByLabelText('Any day in the week'), { target: { value: '2027-01-07' } });
    expect(screen.getByText('Week of 2027-01-04')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(screen.getByText(`Week of ${addDays(thisMonday(), 7)}`)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'This week' }));
    expect(screen.getByRole('button', { name: 'This week' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('says Not planned with no due date', () => {
    renderPage(<Harness />);
    expect(screen.getByText('Not planned')).toBeInTheDocument();
  });
});

describe("This week's plan (V68 GM-FR-03)", () => {
  const row = (overrides: Partial<WeekPlanTask>): WeekPlanTask => ({
    id: 1, code: 'T-001', title: 'Call the bank', dueDate: '2026-12-16', status: 'IN_PROGRESS', reason: 'PLANNED',
    stepId: 3, stepTitle: 'Ask for a loan', goalId: 2, goalTitle: 'Fund the shop', dreamId: 1, dreamTitle: 'Open a shop', ...overrides,
  });
  const week = (overrides: Partial<WeekPlan> = {}): WeekPlan => ({
    weekStart: '2026-12-14', weekEnd: '2026-12-20', thisWeek: '2026-12-14',
    tasksDone: { planned: 2, done: 0, percent: 0 },
    tasks: [row({}), row({ id: 2, title: 'Visit the shop', reason: 'DUE', goalId: 4, goalTitle: 'Find a place' })],
    steps: [{ id: 3, code: 'S-001', title: 'Ask for a loan', goalId: 2, goalTitle: 'Fund the shop', dreamId: 1, dreamTitle: 'Open a shop',
      status: 'IN_PROGRESS', taskCount: 2, progressPercent: 40 }],
    ...overrides,
  });

  it('groups rows by dream and goal, ticks Done with Undo, and unticks back (AC-68-07, AC-68-09, AC-68-10)', async () => {
    vi.mocked(taskApi.getWeekPlan)
      .mockResolvedValueOnce(week())
      .mockResolvedValueOnce(week({ tasks: [row({ status: 'COMPLETED' })], tasksDone: { planned: 1, done: 1, percent: 100 } }))
      .mockResolvedValue(week({ tasks: [row({})] }));
    vi.mocked(taskApi.updateTaskStatus).mockResolvedValue({} as never);
    const onCompleted = vi.fn();
    renderPage(<WeekPlanView token="token" onCompleted={onCompleted} />);

    expect(await screen.findByText('Week of 2026-12-14')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Open a shop' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Find a place' })).toBeInTheDocument();
    expect(screen.getAllByText('Planned')).toHaveLength(2);
    expect(screen.getByText('By due date')).toBeInTheDocument();
    expect(screen.getByText('Tasks done: 0 of 2 · 0%')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'This week' })).not.toBeInTheDocument();
    // V111 (FR-111-20): a planned step is a row of its goal; one with tasks shows how far they are.
    expect(screen.getByText(/Ask for a loan/).closest('li')).toHaveTextContent('Ask for a loanStep · 40% of its tasks done · In progress');
    expect(screen.queryByRole('checkbox', { name: 'Mark Ask for a loan done' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark Call the bank done' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 1, 'COMPLETED');
    expect(onCompleted).toHaveBeenCalledWith('TASK', 1);
    expect(await screen.findByText('Marked "Call the bank" done.')).toBeInTheDocument();
    expect(screen.getByText('Tasks done: 1 of 1 · 100%')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark Call the bank done' }));
    expect(taskApi.updateTaskStatus).toHaveBeenLastCalledWith('token', 1, 'IN_PROGRESS');
  });

  it('moves between weeks and says when nothing is planned (AC-68-08, AC-68-11)', async () => {
    vi.mocked(taskApi.getWeekPlan)
      .mockResolvedValueOnce(week())
      .mockResolvedValueOnce(week({ weekStart: '2026-12-21', weekEnd: '2026-12-27', tasks: [], steps: [],
        tasksDone: { planned: 0, done: 0, percent: null } }))
      .mockResolvedValue(week());
    renderPage(<WeekPlanView token="token" />);
    await screen.findByText('Week of 2026-12-14');
    await userEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(await screen.findByText('Nothing is planned for that week.')).toBeInTheDocument();
    expect(screen.getByText('No tasks planned')).toBeInTheDocument();
    expect(taskApi.getWeekPlan).toHaveBeenLastCalledWith('token', '2026-12-21');
    await userEvent.click(screen.getByRole('button', { name: 'This week' }));
    await waitFor(() => expect(taskApi.getWeekPlan).toHaveBeenLastCalledWith('token', '2026-12-14'));
    await userEvent.click(screen.getByRole('button', { name: 'Previous week' }));
    await waitFor(() => expect(taskApi.getWeekPlan).toHaveBeenLastCalledWith('token', '2026-12-07'));
  });

  it('shows a load error', async () => {
    vi.mocked(taskApi.getWeekPlan).mockRejectedValue(new Error('Offline'));
    renderPage(<WeekPlanView token="token" />);
    expect(await screen.findByText('Offline')).toBeInTheDocument();
  });
});

describe('Stage history (V68 GM-FR-07)', () => {
  it('lists stage changes newest first (AC-68-14)', async () => {
    vi.mocked(growthApi.getStageHistory).mockResolvedValue({
      since: '2026-12-17T00:00:00Z',
      changes: [
        { partnerId: 1, partnerName: 'Dara', fromStage: 'IN_TALKS', toStage: 'AGREED', changedAt: '2026-12-20T10:00:00Z' },
        { partnerId: 1, partnerName: 'Dara', fromStage: 'IDENTIFIED', toStage: 'IN_TALKS', changedAt: '2026-12-18T10:00:00Z' },
      ],
    });
    renderPage(<StageHistoryCard token="token" partnerId={1} status="AGREED" />);
    expect(await screen.findByText('2026-12-20: In talks → Agreed')).toBeInTheDocument();
    expect(screen.getByText('2026-12-18: Identified → In talks')).toBeInTheDocument();
  });

  it('says since when there is no change (AC-68-24)', async () => {
    vi.mocked(growthApi.getStageHistory).mockResolvedValue({ since: '2026-12-17T00:00:00Z', changes: [] });
    renderPage(<StageHistoryCard token="token" partnerId={1} status="TO_CONTACT" />);
    expect(await screen.findByText('No stage changes since 2026-12-17.')).toBeInTheDocument();
  });
});

describe('Weekly summary additions (V68 GM-FR-08)', () => {
  const summary = (overrides: Partial<WeeklySummary>): WeeklySummary => ({
    weekStart: '2026-12-14', weekEnd: '2026-12-20', sundayOpen: false, daysComplete: 3, versesSaved: 0, taskDiligencePercent: null,
    stepsPlanned: 0, stepsDone: 0, stepsDonePercent: null, minutesOnDream: 0, sessionsDone: 0, partnerUpdates: 0, requests: 0,
    attempts: 0, criticismEntries: 0, characterEntries: 0, openConflicts: 0, openSetbacks: 0,
    engines: { mentor: false, partners: false, wisdom: false, focus: false, boldness: false, used: 0 } as never,
    stepsWithoutBackup: [], gapsWithoutSource: [], verses: [], ...overrides,
  });

  it('shows Tasks done % and the stage changes (AC-68-12, AC-68-14)', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(summary({
      tasksPlanned: 10, tasksDone: 7, tasksDonePercent: 70,
      stageChanges: [{ partnerId: 1, partnerName: 'Dara', fromStage: 'IN_TALKS', toStage: 'AGREED', changedAt: '2026-12-16T10:00:00Z' }],
    }));
    renderPage(<WeeklySummaryPanel token="token" onWeekChange={vi.fn()} reviewAction={() => null} />);
    expect(await screen.findByText('7 of 10 · 70%')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Partners and gaps/ }));
    expect(screen.getByText('Dara: In talks → Agreed, Dec 16')).toBeInTheDocument();
  });

  it('says No tasks planned and no stage changes (AC-68-13)', async () => {
    vi.mocked(growthApi.getWeeklySummary).mockResolvedValue(summary({ tasksPlanned: 0, tasksDone: 0, tasksDonePercent: null, stageChanges: [] }));
    renderPage(<WeeklySummaryPanel token="token" onWeekChange={vi.fn()} reviewAction={() => null} />);
    expect(await screen.findByText('No tasks planned')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Partners and gaps/ }));
    expect(screen.getByText('No stage changes this week.')).toBeInTheDocument();
  });
});

describe('Retake comparison (V68 GM-FR-10)', () => {
  const take = (total: number, band: ProfileTake['band']): ProfileTake => ({ id: total, takenOn: '2026-12-01', answers: [], total, band });
  const t = (text: string, values: Record<string, string | number> = {}) =>
    text.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? `{${key}}`));

  it('reads up, same and down a band (AC-68-26 to AC-68-28)', () => {
    expect(retakeComparison(take(41, 'ACHIEVER'), take(30, 'PURSUER'), '2027-03-01', t)).toBe('41 of 50 · Achiever. Up from Pursuer (+11).');
    expect(retakeComparison(take(32, 'PURSUER'), take(30, 'PURSUER'), '2027-03-01', t)).toBe('32 of 50 · Pursuer. Same band as last time (+2).');
    expect(retakeComparison(take(30, 'PURSUER'), take(30, 'PURSUER'), '2027-03-01', t)).toBe('30 of 50 · Pursuer. Same band as last time (no change).');
    expect(retakeComparison(take(36, 'PURSUER'), take(42, 'ACHIEVER'), '2027-03-01', t))
      .toBe('36 of 50 · Pursuer. Down from Achiever (−6). Scores go up and down; your next take opens on 2027-03-01.');
  });
});

describe('Growth metrics → Mentoring (V68 GM-FR-11)', () => {
  it('names the Mentoring figures, shows no target for Profile improves and the BO-3 note', async () => {
    vi.mocked(growthApi.getGrowthMetrics).mockResolvedValue({
      month: '2026-11', updatedAt: '2026-12-17T09:00:00Z', activeUsers: 12, stageHistorySince: '2026-12-17T00:00:00Z',
      sections: [
        { key: 'mentoring', metrics: [
          { key: 'quickStart', value: 75, unit: 'PERCENT', target: 80, atMost: false, met: false, tooFew: false, base: 12 },
          { key: 'profileImproves', value: 33.3, unit: 'PERCENT', target: null, atMost: false, met: null, tooFew: false, base: 12 },
        ] },
      ],
    });
    renderPage(<GrowthMetricsPage />);
    const mentoring = await screen.findByRole('region', { name: 'Mentoring' });
    expect(within(mentoring).getByText('Quick start')).toBeInTheDocument();
    expect(within(mentoring).getByText('Target: 80%')).toBeInTheDocument();
    expect(within(mentoring).getByText('Profile improves')).toBeInTheDocument();
    expect(within(mentoring).getAllByText(/^Target:/)).toHaveLength(1);
    expect(within(mentoring).getByText(/Users who signed up before 2026-12-17 are left out\./)).toBeInTheDocument();
  });
});

describe('Growth metrics → Reminders (V87 FR-87-32)', () => {
  const base = { month: '2026-12', updatedAt: '2026-12-23T09:00:00Z', activeUsers: 12, sections: [] };

  it('shows each week and channel, with words instead of a figure below 10 people', async () => {
    vi.mocked(growthApi.getGrowthMetrics).mockResolvedValue({
      ...base, reminders: [{ week: '2026-12-07', channel: 'EMAIL', sent: 84, used: 31, cameBack: null, turnedOff: null },
        { week: '2026-12-07', channel: 'PUSH', sent: null, used: null, cameBack: null, turnedOff: null }],
    });
    renderPage(<GrowthMetricsPage />);
    const reminders = await screen.findByRole('region', { name: 'Reminders' });
    expect(within(reminders).getByRole('cell', { name: '84' })).toBeInTheDocument();
    expect(within(reminders).getByRole('cell', { name: 'Device' })).toBeInTheDocument();
    // V118: also how many chose fewer reminders or a pause.
    expect(within(reminders).getAllByRole('cell', { name: 'Too few users' })).toHaveLength(10);
  });

  it('says when a month has no reminders', async () => {
    vi.mocked(growthApi.getGrowthMetrics).mockResolvedValue({ ...base, reminders: [] });
    renderPage(<GrowthMetricsPage />);
    expect(await screen.findByText(/No reminders were sent in the weeks of this month/)).toBeInTheDocument();
  });
});

describe('Goal gaps: one source, close, resource type (V68 GM-FR-04 to GM-FR-06)', () => {
  const gap = (overrides: Partial<GoalGap>): GoalGap => ({
    id: 9, goalId: 2, gapType: 'RESOURCE', description: 'A loan', source: null, sourceNeeded: true, ...overrides,
  });
  const helper = { id: 5, code: 'H-005', category: 'MONEY', kind: 'PERSON', name: 'Bank adviser', archived: false } as Helper;

  beforeEach(() => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 2, dreamId: 7, title: 'Find a building' })]);
    vi.mocked(partnerApi.listPartners).mockResolvedValue(page([aPartner({ id: 1, name: 'Sokha', relatedDreamId: 7 })]));
    vi.mocked(helperApi.listHelpers).mockResolvedValue(page([helper]));
    vi.mocked(growthApi.updateGoalGap).mockResolvedValue({} as never);
    vi.mocked(growthApi.setGoalGapClosed).mockResolvedValue({} as never);
  });

  it('picks a helper, then a partner, with Undo (AC-68-17, AC-68-18)', async () => {
    vi.mocked(growthApi.listGoalGaps).mockResolvedValue([gap({ helperId: 5, helperName: 'Bank adviser', sourceNeeded: false })]);
    renderPage(<GapsByGoalPanel token="token" dreamId={7} />);
    expect(await screen.findByText('A loan')).toBeInTheDocument();
    expect(screen.queryByText('Source needed')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Helper' })).toHaveTextContent('Bank adviser');

    await userEvent.click(screen.getByRole('combobox', { name: 'Source' }));
    await userEvent.click(screen.getByRole('option', { name: 'Partner' }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Partner' }));
    await userEvent.click(screen.getByRole('option', { name: 'Sokha' }));
    expect(growthApi.updateGoalGap).toHaveBeenCalledWith('token', 9, expect.objectContaining({ partnerId: 1, helperId: null, source: null }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(growthApi.updateGoalGap).toHaveBeenLastCalledWith('token', 9, expect.objectContaining({ partnerId: null, helperId: 5 }));
  });

  it('turns a text source into a new partner (AC-68-20)', async () => {
    vi.mocked(growthApi.listGoalGaps).mockResolvedValue([gap({ source: 'Dara, accountant', sourceNeeded: false })]);
    vi.mocked(partnerApi.createPartner).mockResolvedValue(aPartner({ id: 8, name: 'Dara, accountant' }));
    renderPage(<GapsByGoalPanel token="token" dreamId={7} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add as a new partner' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Dara, accountant');
    await userEvent.click(screen.getByRole('button', { name: 'Save partner' }));
    expect(partnerApi.createPartner).toHaveBeenCalledWith('token', { name: 'Dara, accountant', supportType: 'OTHER', status: 'TO_CONTACT' }, expect.any(String));
    expect(growthApi.updateGoalGap).toHaveBeenCalledWith('token', 9, expect.objectContaining({ partnerId: 8, source: null }));
  });

  it('closes and reopens a gap, and filters by resource type (AC-68-21 to AC-68-23)', async () => {
    vi.mocked(growthApi.listGoalGaps).mockResolvedValue([
      gap({ resourceType: 'MONEY' }),
      gap({ id: 10, description: 'Old printer', resourceType: 'EQUIPMENT', closedAt: '2026-12-10T00:00:00Z', sourceNeeded: false }),
      gap({ id: 11, gapType: 'SKILL', description: 'Bookkeeping' }),
    ]);
    renderPage(<GapsByGoalPanel token="token" dreamId={7} />);
    expect(await screen.findByText('Closed (1)')).toBeInTheDocument();
    // The chip and the gap's own Resource type box both read Money.
    expect(screen.getAllByText('Money')).toHaveLength(2);
    await userEvent.click(screen.getAllByRole('button', { name: 'Close gap' })[0]);
    expect(growthApi.setGoalGapClosed).toHaveBeenCalledWith('token', 9, true);
    await userEvent.click(screen.getByText('Closed (1)'));
    await userEvent.click(screen.getByRole('button', { name: 'Reopen' }));
    expect(growthApi.setGoalGapClosed).toHaveBeenCalledWith('token', 10, false);

    await userEvent.click(screen.getByRole('combobox', { name: 'Resource type' }));
    await userEvent.click(screen.getByRole('option', { name: 'Money' }));
    expect(screen.getByText('A loan')).toBeInTheDocument();
    expect(screen.queryByText('Bookkeeping')).not.toBeInTheDocument();
  });

  it('sets a resource type on a resource gap', async () => {
    vi.mocked(growthApi.listGoalGaps).mockResolvedValue([gap({})]);
    renderPage(<GapsByGoalPanel token="token" dreamId={7} />);
    await screen.findByText('A loan');
    await userEvent.click(screen.getByRole('combobox', { name: 'Resource type (optional)' }));
    await userEvent.click(screen.getByRole('option', { name: 'Time' }));
    expect(growthApi.updateGoalGap).toHaveBeenCalledWith('token', 9, expect.objectContaining({ resourceType: 'TIME' }));
  });
});
