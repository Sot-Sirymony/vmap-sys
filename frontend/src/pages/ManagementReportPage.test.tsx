import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as reportApi from '../api/reportApi';
import * as savedReportApi from '../api/savedReportApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { expectErrorInDialog } from '../test/dialogErrors';
import { currentLocation, renderPage } from '../test/render';
import { stubScreen } from '../test/screenSize';
import type { Dream, ManagementReport, VisionArea } from '../types/vision';
import { ManagementReportPage } from './ManagementReportPage';

vi.mock('../api/reportApi');
vi.mock('../api/savedReportApi');
vi.mock('../api/dreamApi');
vi.mock('../api/visionAreaApi');
vi.mock('../components/record-detail/RecordDetail', () => ({ RecordDetail: () => <p>Record drawer</p> }));

const report = (overrides: Partial<ManagementReport> = {}): ManagementReport => ({
  scope: { kind: 'ALL', areaId: null, dreamId: null, label: null },
  asOf: '2026-11-16',
  period: { kind: 'THIS_MONTH', from: '2026-11-01', to: '2026-11-16', statusAsOfToday: false, closedBeforeRecording: false },
  periodFigures: { tasksCompleted: 9, progressGained: 12.4, blockersOpened: 1, blockersClosed: 2, tasksBecameOverdue: 3 },
  headline: {
    overallProgress: 41.5,
    goalsByHealth: { RED: 1, AMBER: 1, DONE_OPEN_WORK: 0, GREEN: 0, DONE: 1 },
    totalTasks: 40,
    completedTasks: 12,
    overdueTasks: 5,
    blockedTasks: 2,
    openBlockers: 3,
    dueSoonTasks: 4,
  },
  tasksByStatus: { NOT_STARTED: 10, IN_PROGRESS: 14, WAITING: 2, BLOCKED: 2, COMPLETED: 12, PAUSED: 0 },
  openTasksByPriority: [
    { priority: 'LOW', onTrack: 4, overdue: 0 },
    { priority: 'MEDIUM', onTrack: 10, overdue: 1 },
    { priority: 'HIGH', onTrack: 8, overdue: 3 },
    { priority: 'CRITICAL', onTrack: 1, overdue: 1 },
  ],
  blockersByKind: { MONEY: 2, KNOWLEDGE: 1 },
  unplacedObstacles: 2,
  goals: [
    { goalId: 1, goalCode: 'G-001', goalTitle: 'Collect the data', dreamId: 7, dreamTitle: 'Publish a study', health: 'RED',
      progress: 20, targetDate: '2026-11-01', overdueTasks: 3, blockedItems: 2, nextAction: 'Call the hall manager',
      reasons: [{ code: 'GOAL_OVERDUE', value: 15 }, { code: 'CRITICAL_BLOCKER', value: 1, title: 'No budget' }] },
    { goalId: 2, goalCode: 'G-002', goalTitle: 'Write the paper', dreamId: 7, dreamTitle: 'Publish a study', health: 'AMBER',
      progress: 45, targetDate: '2027-02-01', overdueTasks: 1, blockedItems: 1, nextAction: null,
      reasons: [{ code: 'BEHIND_SCHEDULE', value: 45, elapsed: 70 }] },
    { goalId: 3, goalCode: 'G-003', goalTitle: 'Pick a topic', dreamId: 7, dreamTitle: 'Publish a study', health: 'DONE',
      progress: 100, targetDate: '2026-09-01', overdueTasks: 0, blockedItems: 0, nextAction: null,
      reasons: [{ code: 'COMPLETED' }] },
  ],
  attention: [
    { kind: 'CRITICAL_BLOCKER', itemType: 'OBSTACLE', itemId: 9, title: 'No budget', context: 'Collect the data › Run the survey',
      stepId: 4, goalId: 1 },
    { kind: 'BLOCKED_TASK', itemType: 'TASK', itemId: 11, title: 'Print forms', context: 'Collect the data › Run the survey',
      stepId: 4, goalId: 1 },
  ],
  filters: { priorities: [], owner: null, healths: [], includeCompleted: true },
  owners: ['Dara', 'Sok'],
  trend: [
    { weekEnd: '2026-11-02', progress: 20 },
    { weekEnd: '2026-11-09', progress: 33.4 },
    { weekEnd: '2026-11-16', progress: 41.5 },
  ],
  ...overrides,
});

const areas = [{ id: 3, name: 'Career', archived: false }] as VisionArea[];
const dreams = [{ id: 7, title: 'Publish a study', archived: false }, { id: 8, title: 'Old dream', archived: true }] as Dream[];

describe('ManagementReportPage (V18 MR-FR-01 to MR-FR-13, V50)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([]);
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report());
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue(areas);
    vi.mocked(dreamApi.listDreams).mockResolvedValue(dreams);
  });
  afterEach(() => localStorage.clear());

  const open = (route = '/vision-map/report') => renderPage(<ManagementReportPage />, { route, path: '/vision-map/report' });
  const scopeLine = () => screen.findByRole('region', { name: 'What the report covers' });
  /** FR-50-01: the controls open from Change on the scope line. */
  async function openControls(more = false) {
    await userEvent.click(within(await scopeLine()).getByRole('button', { name: 'Change' }));
    if (more) await userEvent.click(screen.getByRole('button', { name: 'More filters' }));
  }

  it('opens on the Summary tab for all dreams, with one scope line (MRC-01, FR-50-01)', async () => {
    open();
    expect(await scopeLine()).toHaveTextContent(/All dreams · This month · As of Nov 16, 2026/);
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenCalledWith('token', {}, 'en'));
    expect(screen.getByRole('tab', { name: 'Summary' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('41.5%')).toBeInTheDocument();
    // The controls stay closed until Change.
    expect(screen.queryByRole('combobox', { name: 'Report on' })).not.toBeInTheDocument();
    // Tiles link to exactly the rows they count.
    expect(screen.getByRole('link', { name: /Overdue tasks/ })).toHaveAttribute('href', '/tasks?overdue=true');
    expect(screen.getByRole('link', { name: /Blocked tasks/ })).toHaveAttribute('href', '/tasks?status=BLOCKED');
    expect(screen.getByText('2 blockers are not on a step yet, so they are not counted on any goal.')).toBeInTheDocument();
  });

  it('says how many open blockers have no helper yet and links to the obstacles in scope (V38.5)', async () => {
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({ blockersWithoutHelper: 3 }));
    open('/vision-map/report?dreamId=1');
    expect(await screen.findByText('3 open blockers have no helper yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add helpers' })).toHaveAttribute('href', '/obstacles?dreamId=1');
  });

  it('says nothing about helpers when every open blocker has one (V38.5)', async () => {
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({ blockersWithoutHelper: 0 }));
    open();
    await screen.findByText('41.5%');
    expect(screen.queryByText(/have no helper yet/)).not.toBeInTheDocument();
  });

  it('fr125_03_05: the summary card with headline and counts, then numbers, attention before health, period, goals; charts wait', async () => {
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      executiveSummary: ['1 of 2 open goals is off track, 1 is at risk.', '5 tasks overdue.', 'Nothing needs a decision right now.'],
    }));
    open();
    const summary = await screen.findByTestId('executive-summary');
    expect(within(summary).getByRole('heading', { level: 2, name: '1 of 2 open goals is off track, 1 is at risk' })).toBeInTheDocument();
    expect(summary).toHaveTextContent('5 tasks overdue. Nothing needs a decision right now.');
    expect(screen.getByRole('region', { name: 'Executive summary' })).toHaveAttribute('data-worst', 'RED');
    const counts = screen.getByRole('list', { name: 'Goals by health' });
    expect(within(counts).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['0On track', '1At risk', '1Off track', '1Done']);
    const order = ['Executive summary', 'Key metrics', 'Needs attention', 'Goal health', 'This period', 'Goal details']
      .map((name) => screen.getByRole('region', { name }));
    order.slice(1).forEach((region, index) => {
      // eslint-disable-next-line no-bitwise
      expect(order[index].compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
    // FR-125-19: nothing to compare with yet, so there is no box that is off, only what makes it possible.
    expect(within(screen.getByRole('region', { name: 'Compare' })).getByText('Finalise a report to see next time what changed.')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Compare with' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Progress by goal' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Generated/)).not.toBeInTheDocument();
  });

  it('fr125_37: names open goals without a target date, with a link; a dated or finished goal is not counted', async () => {
    const goals = report().goals;
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      executiveSummary: ['1 goal is off track.'],
      goals: [{ ...goals[0], targetDate: null }, { ...goals[1], targetDate: null }, { ...goals[2], targetDate: null }],
    }));
    const { unmount } = open('/vision-map/report?dreamId=7');
    expect(await screen.findByText(/2 goals have no target date, so their progress is not checked against time\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Show these goals' })).toHaveAttribute('href', '/goals?noTarget=true&dreamId=7');
    unmount();

    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({ executiveSummary: ['1 goal is off track.'] }));
    open();
    await screen.findByTestId('executive-summary');
    expect(screen.queryByText(/not checked against time/)).not.toBeInTheDocument();
  });

  it('fr50_04: health in words, with what the words mean', async () => {
    open();
    const tiles = await screen.findByRole('region', { name: 'Key metrics' });
    expect(within(tiles).getByText('Across 2 active goals')).toBeInTheDocument();
    expect(within(tiles).getByText('2 money, 1 knowledge')).toBeInTheDocument();
    expect(within(tiles).getByText(/^Due by /)).toBeInTheDocument();
    // FR-125-16: the meanings open in a window, and focus comes back.
    const meaning = screen.getByRole('button', { name: 'Health definitions' });
    await userEvent.click(meaning);
    const words = screen.getByRole('dialog', { name: 'Health definitions' });
    expect(within(words).getByText('Overdue, or a blocked task or a critical blocker.')).toBeInTheDocument();
    expect(within(words).getByText('Overdue work, an open blocker, or more than 20 points behind schedule.')).toBeInTheDocument();
    await userEvent.click(within(words).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(meaning).toHaveFocus();
  });

  it('fr50_05: each chart once under Charts, in words and as a table, and Charts stays open next time (MRC-03, Q-50-6)', async () => {
    const { unmount } = open();
    await userEvent.click(await screen.findByRole('button', { name: 'Charts' }));
    expect(screen.getAllByRole('region', { name: 'Progress by goal' })).toHaveLength(1);
    expect(screen.getAllByRole('region', { name: 'Open tasks by priority' })).toHaveLength(1);
    const progress = screen.getByRole('region', { name: 'Progress by goal' });
    expect(progress).toHaveTextContent('1 of 3 goals are above 70%; the lowest is Collect the data at 20%.');
    await userEvent.click(within(progress).getByRole('button', { name: 'Show as table' }));
    const redRow = within(progress).getByRole('cell', { name: 'Collect the data' }).closest('tr') as HTMLElement;
    expect(within(redRow).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Collect the data', '20%', 'Off track']);

    const priority = screen.getByRole('region', { name: 'Open tasks by priority' });
    expect(within(priority).getByText('4 of 5 overdue tasks are high or critical priority.')).toBeInTheDocument();
    expect(within(priority).getByText('High priority (8 on track, 3 overdue)')).toBeInTheDocument();
    await userEvent.click(within(priority).getByRole('button', { name: 'Show as table' }));
    const highRow = within(priority).getByRole('cell', { name: 'High' }).closest('tr') as HTMLElement;
    expect(within(highRow).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['High', '8', '3']);

    const status = screen.getByRole('region', { name: 'Tasks by status' });
    expect(within(status).getByText('12 of 40 tasks are completed.')).toBeInTheDocument();
    await userEvent.click(within(status).getByRole('button', { name: 'Show as table' }));
    const completedRow = within(status).getByRole('cell', { name: 'Completed' }).closest('tr') as HTMLElement;
    expect(within(completedRow).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['Completed', '12']);
    await userEvent.click(within(status).getByRole('button', { name: 'Show as chart' }));
    expect(within(status).queryByRole('table')).not.toBeInTheDocument();

    const blockers = screen.getByRole('region', { name: 'Blocked items' });
    expect(within(blockers).getByText('2 blocked tasks and 3 open blockers on steps or tasks.')).toBeInTheDocument();
    await userEvent.click(within(blockers).getByRole('button', { name: 'Show as table' }));
    expect(within(blockers).getByRole('cell', { name: 'Money' })).toBeInTheDocument();
    unmount();

    open();
    expect(await screen.findByRole('button', { name: 'Hide charts' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows the 12-week trend in words and as a table, or says there is no history yet (MR-FR-14)', async () => {
    const { unmount } = open();
    await userEvent.click(await screen.findByRole('button', { name: 'Charts' }));
    const trend = screen.getByRole('region', { name: 'Progress over the last 12 weeks' });
    expect(within(trend).getByText('Average task progress went from 20% to 42% over 3 weeks.')).toBeInTheDocument();
    await userEvent.click(within(trend).getByRole('button', { name: 'Show as table' }));
    const row = within(trend).getByRole('cell', { name: '2026-11-09' }).closest('tr') as HTMLElement;
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['2026-11-09', '33%']);
    unmount();

    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({ trend: [] }));
    open();
    const empty = await screen.findByRole('region', { name: 'Progress over the last 12 weeks' });
    expect(within(empty).getByText('No progress history yet. It builds up as tasks move.')).toBeInTheDocument();
  });

  it('rates each goal with a label, not colour alone; needs attention opens tasks in the drawer (MRC-04, FR-50-14)', async () => {
    open();
    const health = await screen.findByRole('region', { name: 'Goal health' });
    expect(within(screen.getByTestId('goal-health-1')).getByText('Off track')).toBeInTheDocument();
    expect(within(health).getByText('At risk')).toBeInTheDocument();
    expect(within(health).getByText('Done')).toBeInTheDocument();
    // Off track first.
    expect(within(health).getAllByRole('listitem')[0]).toHaveTextContent('Collect the data');

    const attention = screen.getByRole('region', { name: 'Needs attention' });
    expect(within(attention).getByRole('link', { name: /Resolve\s*: No budget/ })).toHaveAttribute('href', '/obstacles?goalId=1');
    expect(within(attention).getByText('Critical blocker · Collect the data › Run the survey')).toBeInTheDocument();

    // FR-50-06: the goal table, with dates in the user's format.
    const details = screen.getByRole('region', { name: 'Goal details' });
    const redRow = within(details).getByRole('cell', { name: 'Collect the data' }).closest('tr') as HTMLElement;
    expect(within(redRow).getByText('Call the hall manager')).toBeInTheDocument();
    expect(within(redRow).getByText('Nov 1, 2026')).toBeInTheDocument();
    expect(within(details).queryByText('2026-11-01')).not.toBeInTheDocument();

    await userEvent.click(within(attention).getByRole('button', { name: /Open task\s*: Print forms/ }));
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/report?open=11&openKind=task'));
    expect(await screen.findByText('Record drawer')).toBeInTheDocument();
  });

  it('reports on one dream or one vision area, kept in the URL (MRC-02)', async () => {
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      scope: { kind: 'DREAM', dreamId: 7, label: 'Publish a study' },
    }));
    open('/vision-map/report?dreamId=7');
    expect(await scopeLine()).toHaveTextContent(/Publish a study · This month · As of/);
    expect(reportApi.getManagementReport).toHaveBeenCalledWith('token', { dreamId: 7 }, 'en');
    // One dream: the goal table has no Dream column, and tiles link within the dream.
    const details = await screen.findByRole('region', { name: 'Goal details' });
    expect(within(details).queryByRole('columnheader', { name: /Dream/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Overdue tasks/ })).toHaveAttribute('href', '/tasks?overdue=true&dreamId=7');

    await openControls();
    await userEvent.click(screen.getByRole('combobox', { name: 'Report on' }));
    await userEvent.click(screen.getByRole('option', { name: 'One vision area' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', { areaId: 3 }, 'en'));
    await userEvent.click(screen.getByRole('combobox', { name: 'Report on' }));
    await userEvent.click(screen.getByRole('option', { name: 'All dreams' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', {}, 'en'));
  });

  it('explains what to add when there is nothing to report; there is no Export tab (MR-FR-05, FR-50-11)', async () => {
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({ goals: [], attention: [], unplacedObstacles: 0 }));
    open('/vision-map/report?tab=export');
    expect(await screen.findByText('Nothing to report yet')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Export' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Summary' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/Check the report before you share a file or link\./)).toBeInTheDocument();
  });

  it('rmFr01: says why each goal has its health, in words under the label', async () => {
    open();
    await screen.findByRole('region', { name: 'Goal health' });
    expect(within(screen.getByTestId('goal-health-1')).getByText('Publish a study · Target date passed 15 days ago · Critical blocker: No budget')).toBeInTheDocument();
    expect(within(screen.getByTestId('goal-health-2')).getByText('Publish a study · Progress 45% with 70% of the time gone')).toBeInTheDocument();
  });

  it('rmFr02: a completed goal with open tasks is "Done – open work" and opens in the drawer', async () => {
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      goals: [{ goalId: 5, goalCode: 'G-005', goalTitle: 'Build the team', dreamId: 7, dreamTitle: 'Publish a study',
        health: 'DONE_OPEN_WORK', progress: 100, targetDate: null, overdueTasks: 0, blockedItems: 0, nextAction: 'Hire',
        reasons: [{ code: 'COMPLETED_OPEN_WORK', value: 2 }] }],
      attention: [{ kind: 'REOPEN_OR_FINISH', itemType: 'GOAL', itemId: 5, title: 'Build the team', context: 'Publish a study',
        stepId: null, goalId: 5 }],
    }));
    open();
    const health = await screen.findByRole('region', { name: 'Goal health' });
    expect(within(health).getByText('Done – open work')).toBeInTheDocument();
    expect(within(health).getByText('Publish a study · Completed, but 2 tasks are still open')).toBeInTheDocument();
    const attention = screen.getByRole('region', { name: 'Needs attention' });
    expect(within(attention).getByText(/Reopen or finish/)).toBeInTheDocument();
    await userEvent.click(within(attention).getByRole('button', { name: /Open goal\s*: Build the team/ }));
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/report?open=5&openKind=goal'));
  });

  it('rmFr08: shows what happened in the period, and notes when status figures are today\'s', async () => {
    const { unmount } = open();
    const period = await screen.findByRole('region', { name: 'This period' });
    expect(within(period).getByText('This month · Nov 1 – 16, 2026')).toBeInTheDocument();
    expect(within(period).getByText('Tasks completed').nextSibling).toHaveTextContent('9');
    expect(within(period).getByText('+12.4 points')).toBeInTheDocument();
    expect(within(period).getByText('Blockers closed').nextSibling).toHaveTextContent('2');
    expect(within(period).queryByText(/Status figures are as of today/)).not.toBeInTheDocument();
    unmount();

    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      period: { kind: 'LAST_MONTH', from: '2026-10-01', to: '2026-10-31', statusAsOfToday: true, closedBeforeRecording: true },
    }));
    open('/vision-map/report?period=LAST_MONTH');
    const past = await screen.findByRole('region', { name: 'This period' });
    expect(within(past).getByText(/Status figures are as of today/)).toBeInTheDocument();
    expect(within(past).getByText(/before the app recorded when blockers were closed/)).toBeInTheDocument();
    expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', { period: 'LAST_MONTH' }, 'en');
    expect(await scopeLine()).toHaveTextContent(/All dreams · Last month · As of/);
  });

  it('rmFr06: picks a preset at once, and a custom period only when its dates are valid', async () => {
    open('/vision-map/report?dreamId=7');
    await screen.findByRole('region', { name: 'This period' });
    expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', { dreamId: 7 }, 'en');
    await openControls();

    await userEvent.click(screen.getByRole('combobox', { name: 'Period' }));
    await userEvent.click(screen.getByRole('option', { name: 'This quarter' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', { dreamId: 7, period: 'THIS_QUARTER' }, 'en'));

    await userEvent.click(screen.getByRole('combobox', { name: 'Period' }));
    await userEvent.click(screen.getByRole('option', { name: 'Custom dates' }));
    const calls = vi.mocked(reportApi.getManagementReport).mock.calls.length;
    await userEvent.type(screen.getByLabelText('From'), '2026-11-10');
    await userEvent.type(screen.getByLabelText('To'), '2026-11-01');
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('The period must start on or before its end.')).toBeInTheDocument();
    expect(reportApi.getManagementReport).toHaveBeenCalledTimes(calls);

    await userEvent.clear(screen.getByLabelText('To'));
    await userEvent.type(screen.getByLabelText('To'), '2026-11-12');
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token',
      { dreamId: 7, period: 'CUSTOM', from: '2026-11-10', to: '2026-11-12' }, 'en'));

    await userEvent.click(screen.getByRole('combobox', { name: 'Period' }));
    await userEvent.click(screen.getByRole('option', { name: 'This month' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', { dreamId: 7 }, 'en'));
  });

  it('rmFr10: More filters by priority, owner, health and completed goals, shown as chips that remove themselves', async () => {
    open();
    await screen.findByRole('region', { name: 'This period' });
    await openControls(true);
    await userEvent.click(screen.getByRole('combobox', { name: 'Priority' }));
    await userEvent.click(screen.getByRole('option', { name: 'Critical' }));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', { priorities: ['CRITICAL'] }, 'en'));
    await userEvent.click(screen.getByRole('combobox', { name: 'Owner' }));
    await userEvent.click(screen.getByRole('option', { name: 'Sok' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', { priorities: ['CRITICAL'], owner: 'Sok' }, 'en'));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Include completed goals' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token',
      { priorities: ['CRITICAL'], owner: 'Sok', includeCompleted: false }, 'en'));
    expect(currentLocation()).toBe('/vision-map/report?priority=CRITICAL&owner=Sok&completed=0');

    const chips = screen.getByRole('group', { name: 'Filters in use' });
    expect(within(chips).getByText('Priority: Critical')).toBeInTheDocument();
    expect(within(chips).getByText('Completed goals left out')).toBeInTheDocument();
    await userEvent.click(within(chips).getByLabelText('Remove Owner: Sok'));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token',
      { priorities: ['CRITICAL'], includeCompleted: false }, 'en'));
    await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', {}, 'en'));
  });

  it('rmFr13: the Details tab lists the rows with search and quick filters', async () => {
    vi.mocked(reportApi.getReportRows).mockResolvedValue([
      { goalId: 1, stepId: 4, taskId: 11, dream: 'Publish a study', goal: 'Collect the data', step: 'Run the survey', task: 'Print forms',
        issues: ['Blocked: Printer broken'], progress: 0, priority: 'HIGH', due: '2026-11-10', nextAction: 'Call', completed: false,
        blocked: true, overdue: true, dueSoon: false },
      { goalId: 1, stepId: 4, taskId: 12, dream: 'Publish a study', goal: 'Collect the data', step: 'Run the survey', task: 'Book room',
        issues: [], progress: 100, priority: 'LOW', due: null, nextAction: '', completed: true, blocked: false, overdue: false, dueSoon: false },
    ]);
    open('/vision-map/report?tab=details');
    const details = await screen.findByRole('region', { name: 'Details' });
    expect(await within(details).findByRole('link', { name: 'Print forms' })).toHaveAttribute('href', '/tasks?stepId=4');
    expect(within(details).getByText('Blocked: Printer broken')).toBeInTheDocument();
    expect(reportApi.getReportRows).toHaveBeenCalledWith('token', {}, 'en');
    await userEvent.click(within(details).getByRole('button', { name: 'Overdue' }));
    expect(within(details).queryByText('Book room')).not.toBeInTheDocument();
    expect(within(details).getByText('1 of 2 rows')).toBeInTheDocument();
    await userEvent.click(within(details).getByRole('button', { name: 'Overdue' }));
    await userEvent.type(within(details).getByRole('searchbox', { name: 'Search the rows' }), 'book');
    expect(within(details).getByText('Book room')).toBeInTheDocument();
    expect(within(details).queryByText('Print forms')).not.toBeInTheDocument();
  });

  it('fr50_09_12: Prepare a report keeps the scope, takes last time\'s sections and language, and opens the four steps', async () => {
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([
      { id: 3, status: 'FINAL', language: 'km', sections: ['COMMENTARY', 'CHANGES'], createdAt: '2026-10-31T09:00:00Z', scopeKind: 'ALL' },
      { id: 2, status: 'FINAL', language: 'en', sections: [], createdAt: '2026-09-30T09:00:00Z', scopeKind: 'ALL' },
    ] as never);
    vi.mocked(savedReportApi.createSavedReport).mockResolvedValue({ id: 42, sections: [] } as never);
    vi.mocked(savedReportApi.saveReportSections).mockResolvedValue({} as never);
    open('/vision-map/report?dreamId=7&period=LAST_MONTH');
    await screen.findByRole('region', { name: 'This period' });
    expect(screen.queryByRole('button', { name: 'Save as report' })).not.toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Prepare a report' })[0]);
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Review before sharing' })).getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/reports/42?prepare=1'));
    expect(savedReportApi.createSavedReport).toHaveBeenCalledWith('token',
      { dreamId: 7, period: 'LAST_MONTH', language: 'km', compareToReportId: undefined });
    expect(savedReportApi.saveReportSections).toHaveBeenCalledWith('token', 42, ['COMMENTARY', 'CHANGES']);
  });

  it('fr125_26_27: Prepare a report shows it as a reader sees it, and saves nothing before Continue (AC-125-06)', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    open();
    await screen.findByRole('region', { name: 'This period' });
    const prepare = screen.getAllByRole('button', { name: 'Prepare a report' })[0];
    await userEvent.click(prepare);
    const review = screen.getByRole('dialog', { name: 'Review before sharing' });
    expect(within(review).getByRole('heading', { level: 2, name: 'All dreams' })).toBeInTheDocument();
    // FR-125-28: the paper says that the figures are not fixed.
    expect(within(review).getByText('In progress · figures as of Nov 16, 2026')).toBeInTheDocument();
    expect(within(review).getByRole('region', { name: 'Executive summary' })).toBeInTheDocument();
    // A reader gets no links into the plan and no list of what needs attention.
    expect(within(review).queryAllByRole('link')).toHaveLength(0);
    expect(within(review).queryByRole('region', { name: 'Needs attention' })).not.toBeInTheDocument();
    expect(within(review).getByRole('button', { name: 'Continue' })).toHaveFocus();
    await userEvent.click(within(review).getByRole('button', { name: 'Print or save as PDF' }));
    expect(print).toHaveBeenCalledTimes(1);
    await userEvent.click(within(review).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(prepare).toHaveFocus();
    expect(savedReportApi.createSavedReport).not.toHaveBeenCalled();
    expect(reportApi.getManagementReport).toHaveBeenCalledTimes(1);
    print.mockRestore();
  });

  it('fr125_29: goes on with a report in progress on the same choices, or starts a new one (AC-125-06)', async () => {
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([
      { id: 9, code: 'R-009', name: 'December', status: 'DRAFT', archived: false, scopeKind: 'DREAM', dreamId: 7, periodKind: 'THIS_MONTH', sections: [],
        filters: { priorities: [], owner: null, healths: [], includeCompleted: true }, language: 'en', createdAt: '2026-12-20T09:00:00' },
    ] as never);
    open('/vision-map/report?dreamId=7');
    await screen.findByRole('region', { name: 'This period' });
    await userEvent.click(screen.getAllByRole('button', { name: 'Prepare a report' })[0]);
    const review = screen.getByRole('dialog', { name: 'Review before sharing' });
    expect(within(review).getByText(/December \(R-009\)/)).toBeInTheDocument();
    expect(within(review).getByRole('button', { name: 'Start a new one' })).toBeInTheDocument();
    await userEvent.click(within(review).getByRole('button', { name: 'Continue the one from Dec 20' }));
    await waitFor(() => expect(currentLocation()).toBe('/vision-map/reports/9?prepare=1'));
    expect(savedReportApi.createSavedReport).not.toHaveBeenCalled();
  });

  it('fr125_31: paper gets every goal in a plain table, in light colours', async () => {
    const [goal] = report().goals;
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      goals: Array.from({ length: 14 }, (_, index) => ({ ...goal, goalId: index + 1, goalTitle: `Goal ${index + 1}` })),
    }));
    document.documentElement.dataset.theme = 'dark';
    open();
    const details = await screen.findByRole('region', { name: 'Goal details' });
    expect(within(details).queryByRole('cell', { name: 'Goal 14' })).not.toBeInTheDocument();
    act(() => { window.dispatchEvent(new Event('beforeprint')); });
    expect(within(details).getByRole('cell', { name: 'Goal 14' })).toBeInTheDocument();
    expect(within(details).queryByRole('button', { name: /Go to/ })).not.toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('light');
    act(() => { window.dispatchEvent(new Event('afterprint')); });
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(within(details).queryByRole('cell', { name: 'Goal 14' })).not.toBeInTheDocument();
    delete document.documentElement.dataset.theme;
  });

  it('says why a report could not be prepared', async () => {
    vi.mocked(savedReportApi.createSavedReport).mockRejectedValue(new Error('You have 200 reports, the most allowed.'));
    open();
    await screen.findByRole('region', { name: 'This period' });
    await userEvent.click(screen.getAllByRole('button', { name: 'Prepare a report' })[0]);
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Review before sharing' })).getByRole('button', { name: 'Continue' }));
    await expectErrorInDialog('You have 200 reports, the most allowed.');
  });

  it('rmFr32: compares with a final report on the same scope, kept in the URL, and shows what changed (RMC-12, RMC-13)', async () => {
    vi.mocked(savedReportApi.listSavedReports).mockResolvedValue([
      { id: 4, code: 'R-004', name: 'October', status: 'FINAL', scopeKind: 'DREAM', dreamId: 7, areaId: null, finalizedAt: '2026-10-31T09:00:00Z',
        createdAt: '2026-10-31T09:00:00Z', sections: [] },
      { id: 5, code: 'R-005', name: 'Other dream', status: 'FINAL', scopeKind: 'DREAM', dreamId: 9, areaId: null, finalizedAt: '2026-10-31T09:00:00Z',
        createdAt: '2026-10-30T09:00:00Z', sections: [] },
      { id: 6, code: 'R-006', name: 'Draft', status: 'DRAFT', scopeKind: 'DREAM', dreamId: 7, areaId: null, createdAt: '2026-10-01T09:00:00Z', sections: [] },
    ] as never);
    const changes = Array.from({ length: 16 }, (_, index) => ({
      kind: 'TASK_COMPLETED' as const, itemType: 'TASK' as const, itemId: 100 + index, title: `Task ${index}`, context: 'Goal › Step',
      before: null, after: null, renamed: false,
    }));
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      scope: { kind: 'DREAM', dreamId: 7, label: 'Publish a study' },
      comparison: {
        reportId: 4, code: 'R-004', name: 'October', asOf: '2026-10-31',
        headline: { overallProgress: 12, totalTasks: 3, completedTasks: 9, overdueTasks: -2, blockedTasks: 0, openBlockers: 1, dueSoonTasks: 0 },
        goals: [
          { goalId: 1, isNew: false, healthBefore: 'AMBER', progressChange: 12, targetBefore: '2026-10-15', previousTitle: 'Collect data' },
          { goalId: 2, isNew: true },
        ],
        removed: [{ goalId: 9, title: 'Old goal', reason: 'ARCHIVED' }, { goalId: 10, title: 'Filtered goal', reason: null }],
        changes: [
          { kind: 'GOAL_WORSE', itemType: 'GOAL', itemId: 1, title: 'Collect the data', context: 'Publish a study', before: 'AMBER',
            after: 'RED', renamed: true },
          { kind: 'DUE_LATER', itemType: 'TASK', itemId: 11, title: 'Print forms', context: null, before: '2026-11-10', after: '2026-11-24',
            renamed: false },
          { kind: 'NEW_BLOCKER', itemType: 'OBSTACLE', itemId: 9, title: 'No budget', before: null, after: 'CRITICAL', renamed: false },
          ...changes,
        ],
        totalChanges: 25,
      },
    }));
    open('/vision-map/report?dreamId=7');
    await openControls();

    // Offered in Change, and with a final report on this scope in the Summary too (FR-125-19).
    await screen.findByRole('region', { name: 'What changed' });
    const [picker] = screen.getAllByRole('combobox', { name: 'Compare with' });
    expect(within(picker).getAllByRole('option').map((option) => option.textContent)).toEqual([
      "Don't compare", 'October (R-004, Oct 31, 2026)']);
    await userEvent.selectOptions(picker, '4');
    await waitFor(() => expect(currentLocation()).toContain('compareTo=4'));
    expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', { dreamId: 7, compareTo: 4 }, 'en');

    // RM-FR-33: each tile shows its change, and says it in words.
    expect(screen.getByText('up 12 points')).toBeInTheDocument();
    expect(screen.getByText('2 fewer overdue tasks')).toBeInTheDocument();
    expect(screen.getByText('1 more open blockers')).toBeInTheDocument();
    expect(screen.getAllByText('no change since the compared report').length).toBeGreaterThan(0);
    // RM-FR-34: a Change column in the goal table.
    const health = screen.getByRole('region', { name: 'Goal details' });
    expect(within(health).getByText('At risk → Off track · +12 points · Target Oct 15, 2026 → Nov 1, 2026 · (renamed)')).toBeInTheDocument();
    expect(within(health).getByText('New')).toBeInTheDocument();
    // RM-FR-35: up to 15 lines, most important first, and the rest on the Details tab.
    const changed = screen.getByRole('region', { name: 'What changed' });
    expect(within(changed).getByText('Since October (R-004), figures fixed on Oct 31, 2026')).toBeInTheDocument();
    expect(within(changed).getAllByRole('listitem')).toHaveLength(15 + 2);
    expect(within(changed).getByText(/Collect the data \(renamed\) · At risk → Off track/)).toBeInTheDocument();
    expect(within(changed).getByText(/Print forms · Nov 10, 2026 → Nov 24, 2026/)).toBeInTheDocument();
    expect(within(changed).getByText(/No budget · Critical/)).toBeInTheDocument();
    expect(within(changed).getByText('Archived', { exact: false })).toBeInTheDocument();
    expect(within(changed).getByText('Filtered goal')).toBeInTheDocument();
    // What changed comes before what needs attention.
    // eslint-disable-next-line no-bitwise
    expect(changed.compareDocumentPosition(screen.getByRole('region', { name: 'Needs attention' })) & Node.DOCUMENT_POSITION_FOLLOWING)
      .toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Compare' })).not.toBeInTheDocument();
    // FR-125-20: the choice stands in the card's head now.
    expect(within(changed).getByRole('combobox', { name: 'Compare with' })).toHaveValue('4');
    await userEvent.click(within(changed).getByRole('button', { name: 'and 10 more: see the Details tab' }));
    await waitFor(() => expect(currentLocation()).toContain('tab=details'));

    // Preparing a report keeps the comparison.
    vi.mocked(savedReportApi.createSavedReport).mockResolvedValue({ id: 42, sections: [] } as never);
    await userEvent.click(screen.getAllByRole('button', { name: 'Prepare a report' })[0]);
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Review before sharing' })).getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(savedReportApi.createSavedReport).toHaveBeenCalledWith('token',
      expect.objectContaining({ dreamId: 7, compareTo: 4, compareToReportId: 4 })));
  });

  it('rmFr32: a new scope drops the comparison', async () => {
    open('/vision-map/report?dreamId=7&compareTo=4');
    await screen.findByRole('region', { name: 'This period' });
    await openControls();
    expect(screen.getAllByRole('combobox', { name: 'Compare with' })[0]).toBeDisabled();
    await userEvent.click(screen.getByRole('combobox', { name: 'Report on' }));
    await userEvent.click(screen.getByRole('option', { name: 'All dreams' }));
    await waitFor(() => expect(reportApi.getManagementReport).toHaveBeenLastCalledWith('token', {}, 'en'));
  });

  it('fr125_14_15_17: five goals and five items at first; the rest is one press away', async () => {
    const [goal] = report().goals;
    const [item] = report().attention;
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      goals: Array.from({ length: 12 }, (_, index) => ({ ...goal, goalId: index + 1, goalTitle: `Goal ${index + 1}` })),
      attention: Array.from({ length: 10 }, (_, index) => ({ ...item, itemId: index + 1, title: `Item ${index + 1}` })),
    }));
    open();
    const health = await screen.findByRole('region', { name: 'Goal health' });
    expect(within(health).getAllByRole('listitem')).toHaveLength(5);
    await userEvent.click(within(health).getByRole('button', { name: 'Show all 12 goals' }));
    expect(screen.getByRole('region', { name: 'Goal details' })).toHaveFocus();

    const attention = screen.getByRole('region', { name: 'Needs attention' });
    expect(within(attention).getAllByRole('listitem')).toHaveLength(5);
    await userEvent.click(within(attention).getByRole('button', { name: 'Show all 10 items' }));
    expect(within(attention).getAllByRole('listitem')).toHaveLength(10);
    await userEvent.click(within(attention).getByRole('button', { name: 'Show fewer' }));
    expect(within(attention).getAllByRole('listitem')).toHaveLength(5);
  });

  it('fr125_24: a goal chosen in Goal details narrows that table only (AC-125-10)', async () => {
    open();
    const details = await screen.findByRole('region', { name: 'Goal details' });
    expect(within(details).getByText('3 of 3 goals')).toBeInTheDocument();
    await userEvent.selectOptions(within(details).getByRole('combobox', { name: 'Goal' }), 'Write the paper');
    expect(within(details).getByText('1 of 3 goals')).toBeInTheDocument();
    expect(within(details).queryByRole('cell', { name: 'Collect the data' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Goal health' })).getAllByRole('listitem')).toHaveLength(3);
    expect(reportApi.getManagementReport).toHaveBeenCalledTimes(1);
  });

  it('fr125_10_18: when all is well nothing is red, and a line says that nothing needs attention (AC-125-02)', async () => {
    const [goal] = report().goals;
    vi.mocked(reportApi.getManagementReport).mockResolvedValue(report({
      executiveSummary: ['The goal is on track.', 'Nothing is overdue.', 'Nothing needs a decision right now.'],
      headline: { ...report().headline, overallProgress: 100, overdueTasks: 0, blockedTasks: 0, openBlockers: 0,
        goalsByHealth: { RED: 0, AMBER: 0, DONE_OPEN_WORK: 1, GREEN: 1, DONE: 0 } },
      blockersByKind: {}, attention: [], goals: [{ ...goal, health: 'GREEN', reasons: [{ code: 'ON_TRACK' }] }],
    }));
    const { container } = open();
    const tiles = await screen.findByRole('region', { name: 'Key metrics' });
    expect(container.querySelector('[data-alarm]')).toBeNull();
    expect(within(tiles).getByText('Nothing is late')).toBeInTheDocument();
    expect(within(tiles).getByText('Nothing is blocked')).toBeInTheDocument();
    expect(within(tiles).queryAllByRole('link')).toHaveLength(0);
    expect(within(screen.getByRole('region', { name: 'Needs attention' })).getByText('Nothing needs attention right now.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Executive summary' })).not.toHaveAttribute('data-worst');
    // FR-125-07: a fifth count only when a finished goal still has open work.
    expect(within(screen.getByRole('list', { name: 'Goals by health' })).getAllByRole('listitem')).toHaveLength(5);
    // FR-125-24: one goal needs no choice.
    expect(within(screen.getByRole('region', { name: 'Goal details' })).queryByRole('combobox', { name: 'Goal' })).not.toBeInTheDocument();
  });

  it('fr125_34: on a phone what needs attention comes before the numbers', async () => {
    stubScreen(390);
    try {
      open();
      const attention = await screen.findByRole('region', { name: 'Needs attention' });
      // eslint-disable-next-line no-bitwise
      expect(attention.compareDocumentPosition(screen.getByRole('region', { name: 'Key metrics' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('fr125_04: Summary and Details are a tab list that works with the arrow keys and keeps focus', async () => {
    vi.mocked(reportApi.getReportRows).mockResolvedValue([]);
    open();
    const summary = await screen.findByRole('tab', { name: 'Summary' });
    summary.focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    const details = screen.getByRole('tab', { name: 'Details' });
    await waitFor(() => expect(details).toHaveAttribute('aria-selected', 'true'));
    expect(details).toHaveFocus();
    expect(currentLocation()).toBe('/vision-map/report?tab=details');
  });

  it('shows why the report could not load', async () => {
    vi.mocked(reportApi.getManagementReport).mockRejectedValue(new Error('Dream not found'));
    open('/vision-map/report?dreamId=99');
    expect(await screen.findByText('Dream not found')).toBeInTheDocument();
  });
});
