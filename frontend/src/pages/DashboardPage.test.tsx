import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as accountApi from '../api/accountApi';
import * as savedReportApi from '../api/savedReportApi';
import * as dashboardApi from '../api/dashboardApi';
import * as taskApi from '../api/taskApi';
import * as growthApi from '../api/growthApi';
import * as streamlineApi from '../api/streamlineApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { setCurrentLanguage } from '../i18n/translate';
import { aDream, aTask, aVisionArea } from '../test/builders';
import { resetHideWisdom } from '../hooks/useHideWisdom';
import { currentLocation, renderPage } from '../test/render';
import { stubScreen } from '../test/screenSize';
import type { GrowthDashboard } from '../types/growth';
import type { DashboardSummary } from '../types/vision';
import { localDateIso } from '../utils/localDate';
// The topics load on demand. Loaded here first, so a test does not wait on the import itself.
import '../components/dashboard/DashboardTopics';
import { DashboardPage } from './DashboardPage';

vi.mock('../api/accountApi');
vi.mock('../api/savedReportApi');
vi.mock('../api/dashboardApi');
vi.mock('../api/gratitudeEntryApi');
vi.mock('../api/growthApi');
vi.mock('../api/streamlineApi');
vi.mock('../components/record-detail/RecordDetail', () => ({ RecordDetail: ({ id }: { id: number }) => <p>Record {id}</p> }));
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const noAttention = {
  blockedTasksWithoutPartner: [], complexStepsWithoutTasks: [], dreamsWithoutGoals: [], goalsWithoutSteps: [],
  inactiveMoonshotGoals: [], inactiveMoonshotDreams: [], starvedVisionAreas: [],
};

const empty: DashboardSummary = {
  totalVisionAreas: 0, activeDreams: 0, activeGoals: 0, activeTasks: 0, completedTasks: 0, overdueTasks: 0, blockedTasks: 0,
  averageProgress: 0, tasksDueThisWeek: 0, tasksDueInPeriod: 0, completedTasksInPeriod: 0, goalsByStatus: {}, dreamsByVisionArea: {},
  tasksByStatus: {}, tasksByPriority: {}, activeObstaclesByType: {}, partnersByStatus: {}, reviewCadence: {}, progressTrend: [],
  visionAreaProgress: [], priorityTasks: [], nextUpTasks: [], weeksWithDiligence: 0, moonshotGoals: 0, moonshotDreams: 0, attention: noAttention,
  energyBudget: { charge: 0, neutral: 0, drain: 0, net: 0 }, gratitude: { countThisWeek: 0, recent: [] },
};

const growth = {
  currentDreamId: 7, currentDreamTitle: 'Open a clinic', launchStage: { stage: 'CLIMB', goalsDone: 2, goalsTotal: 4, percent: 50 },
  thisWeek: { daysComplete: 3, taskDiligencePercent: null, stepsPlanned: 5, stepsDone: 1, stepsDonePercent: 20 },
  streak: 5, longestStreak: 9, wisdom: [], mentoring: [], dreamConversion: [], profileBand: null, focusChain: null, weeks: [],
} as unknown as GrowthDashboard;

const ethics = aTask({ id: 1, title: 'Submit ethics form', dueDate: '2020-01-10', priority: 'CRITICAL', status: 'BLOCKED', progressPercent: 20, blockerReason: 'Waiting for the faculty form' });
const pubmed = aTask({ id: 2, title: 'Search PubMed', dueDate: '2099-01-31', priority: 'HIGH', status: 'IN_PROGRESS', progressPercent: 60 });

const known: DashboardSummary = {
  ...empty,
  totalVisionAreas: 3, activeDreams: 4, activeGoals: 6, activeTasks: 12, completedTasks: 9, overdueTasks: 2, blockedTasks: 1,
  averageProgress: 41.6, tasksDueThisWeek: 5, tasksDueInPeriod: 8, completedTasksInPeriod: 7,
  goalsByStatus: { IN_PROGRESS: 4, NOT_STARTED: 2 },
  dreamsByVisionArea: { Career: 3, Health: 1 },
  tasksByStatus: { BLOCKED: 1, IN_PROGRESS: 5 },
  tasksByPriority: { HIGH: 4, CRITICAL: 1 },
  activeObstaclesByType: { TIME: 2 },
  partnersByStatus: { TO_CONTACT: 2, ACTIVE: 1 },
  weeksWithDiligence: 3,
  priorityTasks: [ethics, pubmed],
  nextUpTasks: [ethics, pubmed],
};

/** Reduced motion, so numbers show their final value at once. */
function preferReducedMotion() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/** V102 (FR-102-18): the topics the person of the tests has open. */
const openTopics = (...topics: string[]) => window.localStorage.setItem('vms.v102.dashboardTopics.1', JSON.stringify(topics));

const pressure = () => screen.getByRole('region', { name: 'Task pressure' });
const kpi = (label: string) => within(pressure()).getByText(label).closest('a, div') as HTMLElement;

describe('DashboardPage (BRD 25)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    preferReducedMotion();
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue(known);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' }), aVisionArea({ id: 2, name: 'Health' })]);
    // The account cards load on their own; they are tested with their components.
    vi.mocked(accountApi.getProgressMetrics).mockReturnValue(new Promise(() => undefined));
    vi.mocked(accountApi.getReminderSettings).mockReturnValue(new Promise(() => undefined));
    vi.mocked(growthApi.getGrowthDashboard).mockReturnValue(new Promise(() => undefined));
    vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: false });
    vi.mocked(streamlineApi.listStreamlineCandidates).mockResolvedValue([]);
    vi.mocked(savedReportApi.getReportReminder).mockReturnValue(new Promise(() => undefined));
  });
  afterEach(() => {
    setCurrentLanguage('en');
    window.localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('greets the person and reads Today, then three folded topics (D-25-2, D-102-4)', async () => {
    renderPage(<DashboardPage />);
    expect(await screen.findByRole('heading', { level: 1, name: /^Good (morning|afternoon|evening), Test$/ })).toBeInTheDocument();
    const zones = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(zones).toEqual(['Today', 'Progress', expect.stringMatching(/^Habits and growth/), expect.stringMatching(/^Plan quality/)]);
  });

  it('shows the task pressure figures, each linked to the list it counts (D-25-3)', async () => {
    renderPage(<DashboardPage />);
    await screen.findByText('Overdue Tasks');
    expect(within(kpi('Due this month')).getByTestId('kpi-number')).toHaveTextContent('8');
    expect(within(pressure()).getByText('7 completed this month')).toBeInTheDocument();
    expect(within(kpi('Overdue Tasks')).getByTestId('kpi-number')).toHaveTextContent('2');
    expect(within(pressure()).getByText('Overdue Tasks').closest('a')).toHaveAttribute('href', '/tasks?overdue=true');
    expect(within(pressure()).getByText('Blocked').closest('a')).toHaveAttribute('href', '/?show=blocked');
  });

  it('turns a zero into "All clear" (DA-FR-05)', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, overdueTasks: 0, blockedTasks: 0 });
    renderPage(<DashboardPage />);
    await screen.findByText('Overdue Tasks');
    expect(within(pressure()).getAllByText('All clear')).toHaveLength(2);
  });

  describe('one truth (V102)', () => {
    const signals = {
      blocked: 2, goalsOffTrack: 1, goalsAtRisk: 0,
      blockedTasks: [{ id: 1, title: 'Submit ethics form', where: 'Get approval', reason: 'Waiting for the faculty form' }],
      blockedSteps: [{ id: 9, title: 'Hire a nurse', where: 'Open the clinic', reason: 'No money for a nurse' }],
      criticalObstacles: [{ id: 3, title: 'No money for a nurse', where: 'Hire a nurse', reason: null }],
    };

    it('counts blocked steps with the tasks, and lists both with what holds them up (FR-102-13, AC-102-08)', async () => {
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, signals });
      renderPage(<DashboardPage />);
      await screen.findByText('Overdue Tasks');
      expect(within(kpi('Blocked')).getByTestId('kpi-number')).toHaveTextContent('2');
      expect(within(pressure()).getByText(/1 step, 1 task/)).toBeInTheDocument();
      await userEvent.click(within(pressure()).getByText('Blocked'));
      const dialog = within(await screen.findByRole('dialog', { name: 'Blocked' }));
      expect(dialog.getByRole('link', { name: /Hire a nurse.*No money for a nurse/ })).toHaveAttribute('href', '/steps/9');
      expect(dialog.getByRole('link', { name: /Submit ethics form.*Waiting for the faculty form/ })).toHaveAttribute('href', '/tasks/1');
      expect(dialog.getByRole('link', { name: 'Show the blocked tasks on Tasks' })).toHaveAttribute('href', '/tasks?status=BLOCKED');
      await userEvent.click(dialog.getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(currentLocation()).toBe('/'));
    });

    it('says nothing green with a goal off track or a critical obstacle (FR-102-14, AC-102-09)', async () => {
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, overdueTasks: 0, blockedTasks: 0,
        signals: { ...signals, blocked: 0, blockedTasks: [], blockedSteps: [] } });
      openTopics('plan');
    renderPage(<DashboardPage />);
      await screen.findByText('Overdue Tasks');
      expect(screen.queryByText('All clear')).not.toBeInTheDocument();
      expect(screen.queryByText('Your map holds together')).not.toBeInTheDocument();
      expect(await screen.findByText('Goals off track')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '1 open critical obstacle No money for a nurse Solve them' })).toHaveAttribute('href', '/obstacles?severity=CRITICAL');
    });

    it('counts hidden trouble without naming it, and calls nothing clear over it (V102.1)', async () => {
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, overdueTasks: 0,
        signals: { ...signals, blocked: 3, goalsOffTrack: 0, criticalObstacles: [], hiddenCriticalObstacles: 1 } });
      renderPage(<DashboardPage />);
      await screen.findByText('Overdue Tasks');
      expect(screen.queryByText('All clear')).not.toBeInTheDocument();
      expect(screen.queryByText('Your map holds together')).not.toBeInTheDocument();
      expect(within(pressure()).getByText(/1 step, 1 task · 1 more in hidden items/)).toBeInTheDocument();
      await userEvent.click(within(pressure()).getByText('Blocked'));
      expect(within(await screen.findByRole('dialog', { name: 'Blocked' })).getByText('1 more in hidden items')).toBeInTheDocument();
    });

    it('says in Needs attention how much is on hidden items, not that nothing is wrong (V102.1)', async () => {
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, overdueTasks: 0,
        signals: { ...signals, blocked: 0, goalsOffTrack: 0, blockedSteps: [], blockedTasks: [], criticalObstacles: [], hiddenCriticalObstacles: 1 } });
      renderPage(<DashboardPage />);
      const card = within(await screen.findByRole('region', { name: 'Needs attention' }));
      expect(await card.findByText('1 more in hidden items')).toBeInTheDocument();
      expect(card.queryByText('Nothing is blocked, late or missing in your plan.')).not.toBeInTheDocument();
    });

    it('explains each figure behind "What is this?" (FR-102-15)', async () => {
      renderPage(<DashboardPage />);
      await screen.findByText('Overdue Tasks');
      const button = within(pressure()).getByRole('button', { name: 'What is this?' });
      expect(screen.queryByText('The average progress of your goals.')).not.toBeInTheDocument();
      await userEvent.click(button);
      expect(button).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('The average progress of your goals.')).toBeInTheDocument();
      expect(screen.getByText(/^Tasks with the status Blocked, and steps with/)).toBeInTheDocument();
    });
  });

  describe('the shorter Dashboard (V102)', () => {
    const topic = (name: RegExp) => screen.findByRole('button', { name });
    const needs = () => screen.findByRole('list', { name: 'Needs attention' });
    const item = (id: number, title: string, reason: string | null = null) => ({ id, title, where: null, reason });

    it('says what is wrong in at most three lines, the most serious first (FR-102-17)', async () => {
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, attention: { ...noAttention, dreamsWithoutGoals: [aDream()] },
        signals: { blocked: 1, goalsOffTrack: 1, goalsAtRisk: 0, blockedTasks: [item(1, 'Submit ethics form', 'Waiting')], blockedSteps: [], criticalObstacles: [item(3, 'No money'), item(4, 'No time')] } });
      renderPage(<DashboardPage />);
      const lines = within(await needs()).getAllByRole('link');
      expect(lines.map((line) => line.textContent)).toEqual([
        '2 open critical obstaclesNo money, No timeSolve them', '1 blockedSubmit ethics form: WaitingSee why', '2 late tasksOpen the list',
      ]);
      expect(lines.map((line) => line.getAttribute('href'))).toEqual(['/obstacles?severity=CRITICAL', '/?show=blocked', '/tasks?overdue=true']);
    });

    it('goes on with the gaps in the plan, and says so in one line when nothing is wrong (FR-102-17)', async () => {
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, overdueTasks: 0, attention: { ...noAttention, dreamsWithoutGoals: [aDream()] } });
      const { unmount } = renderPage(<DashboardPage />);
      expect(within(await needs()).getAllByRole('link').map((line) => line.textContent)).toEqual(['Dreams with no goals: 1Add goals']);
      unmount();
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, overdueTasks: 0 });
      renderPage(<DashboardPage />);
      expect(await screen.findByText('Nothing is blocked, late or missing in your plan.')).toBeInTheDocument();
      expect(await topic(/^Plan quality.*Nothing to fix$/)).toBeInTheDocument();
    });

    it('folds the topics behind their most important figure, and still has an opened one open tomorrow (FR-102-18, AC-102-10)', async () => {
      vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue(growth);
      const { unmount } = renderPage(<DashboardPage />);
      expect(await topic(/^Progress.*This week: 1 of 5 planned steps done$/)).toHaveAttribute('aria-expanded', 'false');
      const habits = await topic(/^Habits and growth.*Streak: 5 days$/);
      expect(screen.queryByText('Energy budget')).not.toBeInTheDocument();
      expect(accountApi.getProgressMetrics).not.toHaveBeenCalled();
      expect(streamlineApi.listStreamlineCandidates).not.toHaveBeenCalled();

      await userEvent.click(habits);
      expect(habits).toHaveAttribute('aria-expanded', 'true');
      expect(await screen.findByText('Energy budget')).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'This week' })).toBeInTheDocument();
      unmount();
      const again = renderPage(<DashboardPage />);
      expect(await topic(/^Habits and growth/)).toHaveAttribute('aria-expanded', 'true');
      expect(await topic(/^Progress/)).toHaveAttribute('aria-expanded', 'false');
      await userEvent.click(await topic(/^Habits and growth/));
      expect(screen.queryByText('Energy budget')).not.toBeInTheDocument();
      again.unmount();
      renderPage(<DashboardPage />);
      expect(await topic(/^Habits and growth/)).toHaveAttribute('aria-expanded', 'false');
    });

    it('shows the current dream with the overall progress, and the gratitude count with the wisdom tools hidden', async () => {
      resetHideWisdom();
      vi.mocked(growthApi.getGrowthSettings).mockResolvedValue({ hideWisdom: true });
      vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue({ ...growth, thisWeek: { ...growth.thisWeek, stepsPlanned: 0 } });
      renderPage(<DashboardPage />);
      expect(within(await screen.findByRole('region', { name: 'Overall progress' })).getByRole('link', { name: 'Current dream: Open a clinic' })).toHaveAttribute('href', '/dreams/7');
      expect(await topic(/^Habits and growth.*0 logged this week$/)).toBeInTheDocument();
      expect(await topic(/No steps planned for this week$/)).toBeInTheDocument();
      resetHideWisdom();
    });

    it('loads the growth figures again after an error, in the topics that need them', async () => {
      vi.mocked(growthApi.getGrowthDashboard).mockRejectedValueOnce(new Error('Down')).mockResolvedValue(growth);
      openTopics('progress', 'habits');
      renderPage(<DashboardPage />);
      const card = await screen.findByRole('region', { name: 'Steps and tasks done each week' });
      await userEvent.click(await within(card).findByRole('button', { name: 'Try again' }));
      expect(await screen.findByText('Streak: 5 days · Longest streak: 9 days')).toBeInTheDocument();
    });

    it('has no heading twice with every topic open (FR-102-21)', async () => {
      vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue(growth);
      openTopics('progress', 'habits', 'plan');
      renderPage(<DashboardPage />);
      await screen.findByRole('heading', { name: 'Routine' });
      const names = screen.getAllByRole('heading').map((heading) => heading.textContent);
      expect(new Set(names).size).toBe(names.length);
    });
  });

  it('shows overall progress as a ring, with the portfolio counts', async () => {
    renderPage(<DashboardPage />);
    expect((await screen.findAllByRole('img', { name: 'Overall progress: 42%' })).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('3 areas · 4 dreams · 6 goals · 12 open tasks')).toBeInTheDocument();
  });

  it('shows the change in progress over the trend window', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({
      ...known,
      progressTrend: [{ weekEnd: '2026-10-31', progress: 30 }, { weekEnd: '2026-11-07', progress: 42 }],
    });
    openTopics('progress');
    renderPage(<DashboardPage />);
    expect(await screen.findByText('+12 pts')).toBeInTheDocument();
    expect(screen.queryByText('Progress trend')).not.toBeInTheDocument(); // V102 (D-102-5): one progress chart remains
  });

  it('asks for this calendar month by default, and links the due figure to the same window', async () => {
    renderPage(<DashboardPage />);
    await screen.findByText('Overdue Tasks');
    const [, scope, from = '', to = ''] = vi.mocked(dashboardApi.getDashboardSummary).mock.calls[0];
    expect(scope).toBe('');
    expect(from).toMatch(/^\d{4}-\d{2}-01$/);
    expect(to.slice(0, 7)).toBe(from.slice(0, 7));
    expect(within(pressure()).getByText('Due this month').closest('a')).toHaveAttribute('href', `/tasks?dueFrom=${from}&dueTo=${to}`);
  });

  it('lists what to do next: overdue first, with the blocker shown (DA-FR-02)', async () => {
    renderPage(<DashboardPage />);
    const card = await screen.findByRole('region', { name: 'Next up' });
    const rows = within(card).getAllByRole('listitem');
    expect(within(rows[0]).getByText('Submit ethics form')).toBeInTheDocument();
    expect(within(rows[0]).getByText(/days late$/)).toBeInTheDocument();
    expect(within(rows[0]).getByText('Blocked')).toBeInTheDocument();
    expect(within(rows[0]).getByText('Waiting for the faculty form')).toBeInTheDocument();
    expect(within(card).getByText('1 Critical · 4 High open')).toBeInTheDocument();
  });

  it('falls back to the priority list when the server sends no next-up list', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, nextUpTasks: undefined });
    renderPage(<DashboardPage />);
    const card = await screen.findByRole('region', { name: 'Next up' });
    expect(within(card).getByText('Search PubMed')).toBeInTheDocument();
  });

  it('completes a task from Next up and refreshes the figures', async () => {
    vi.mocked(taskApi.updateTaskStatus).mockResolvedValue({ ...pubmed, status: 'COMPLETED' });
    renderPage(<DashboardPage />);
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark Search PubMed as done' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 2, 'COMPLETED');
    expect(await screen.findByText('Task completed: Search PubMed')).toBeInTheDocument();
    await waitFor(() => expect(dashboardApi.getDashboardSummary).toHaveBeenCalledTimes(2));
  });

  it('a completed task can be brought back with its old progress (V100, FR-100-20, FR-100-21)', async () => {
    const half = { ...pubmed, progressPercent: 40 };
    vi.mocked(taskApi.getTask).mockResolvedValueOnce(half).mockResolvedValue({ ...half, status: 'COMPLETED', progressPercent: 100 });
    vi.mocked(taskApi.updateTaskStatus).mockResolvedValue({ ...half, status: 'COMPLETED', progressPercent: 100 });
    renderPage(<DashboardPage />);
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark Search PubMed as done' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(taskApi.updateTask).toHaveBeenCalledWith('token', 2, expect.objectContaining({ status: pubmed.status, progressPercent: 40 })));
    await waitFor(() => expect(dashboardApi.getDashboardSummary).toHaveBeenCalledTimes(3));
  });

  it('says why a task could not be completed', async () => {
    vi.mocked(taskApi.updateTaskStatus).mockRejectedValue(new Error('Say what changed before leaving Blocked.'));
    renderPage(<DashboardPage />);
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark Submit ethics form as done' }));
    expect(await screen.findByText('Say what changed before leaving Blocked.')).toBeInTheDocument();
  });

  it('ranks vision areas lowest first and links each to its dreams', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({
      ...known,
      visionAreaProgress: [{ name: 'Career', progress: 55 }, { name: 'Health', progress: 20 }],
    });
    openTopics('progress');
    renderPage(<DashboardPage />);
    const list = await screen.findByRole('list', { name: 'Vision Area progress' });
    const rows = within(list).getAllByRole('link');
    expect(rows[0]).toHaveTextContent('Health');
    expect(rows[0]).toHaveAttribute('href', '/dreams?visionAreaId=2');
    expect(rows[1]).toHaveTextContent('Career');
    expect(within(list).getByText('3 dreams')).toBeInTheDocument();
  });

  it('shows goals and tasks as stacked status bars, with a table that links each count', async () => {
    openTopics('progress');
    renderPage(<DashboardPage />);
    expect(await screen.findByRole('img', { name: /^Goals: 6\. Not started 2, In progress 4/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Tasks: 6\./ })).toBeInTheDocument();
    const card = screen.getByRole('region', { name: 'Goals and tasks by status' });
    await userEvent.click(within(card).getByRole('button', { name: 'View as table' }));
    expect(within(card).getByRole('link', { name: '4' })).toHaveAttribute('href', '/goals?status=IN_PROGRESS');
  });

  it('shows dreams by vision area as linked counts', async () => {
    openTopics('progress');
    renderPage(<DashboardPage />);
    await screen.findByText('Dreams by vision area');
    await waitFor(() => expect(screen.getByRole('link', { name: 'Career 3' })).toHaveAttribute('href', '/dreams?visionAreaId=1'));
  });

  it('names the obstacle types, largest first, in the Insights card', async () => {
    openTopics('plan');
    renderPage(<DashboardPage />);
    const obstacles = await screen.findByRole('list', { name: 'Top obstacles' });
    expect(within(obstacles).getByRole('link', { name: 'Time' })).toHaveAttribute('href', '/obstacles?type=TIME');
    expect(screen.getByRole('link', { name: /1 blocked task/ })).toHaveAttribute('href', '/tasks?status=BLOCKED');
  });

  it('shows the partner pipeline with links to each status', async () => {
    openTopics('plan');
    renderPage(<DashboardPage />);
    await userEvent.click(await screen.findByRole('tab', { name: 'Partners' }));
    expect(screen.getByRole('link', { name: 'To contact (2)' })).toHaveAttribute('href', '/partners?status=TO_CONTACT');
    expect(screen.getByRole('link', { name: 'Active (1)' })).toHaveAttribute('href', '/partners?status=ACTIVE');
    expect(within(screen.getByRole('list', { name: 'Partner pipeline' })).getAllByRole('listitem')).toHaveLength(4);
  });

  it('moves between Insights tabs with the arrow keys', async () => {
    openTopics('plan');
    renderPage(<DashboardPage />);
    const first = await screen.findByRole('tab', { name: 'Obstacles' });
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Partners' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Partners' })).toHaveFocus();
  });

  it('shows the review habit: streak, heatmap and diligence', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, reviewCadence: { [localDateIso()]: 2 } });
    openTopics('plan');
    renderPage(<DashboardPage />);
    await userEvent.click(await screen.findByRole('tab', { name: 'Reviews' }));
    expect(screen.getByText('week review streak')).toBeInTheDocument();
    expect(screen.getByText('3 of the last 12 weeks include a diligence checkup.')).toBeInTheDocument();
    expect(screen.getByText('Less')).toBeInTheDocument();
  });

  it('says plainly when a card has nothing to show yet', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...empty, totalVisionAreas: 1, activeDreams: 1, activeGoals: 1 });
    vi.mocked(growthApi.getGrowthDashboard).mockResolvedValue(growth);
    openTopics('progress', 'plan');
    renderPage(<DashboardPage />);
    expect(await screen.findByText('Nothing open right now. Add a task to a goal to see it here.')).toBeInTheDocument();
    expect(await screen.findByText('No vision areas yet.')).toBeInTheDocument();
    expect(screen.getByText('No goals or tasks yet.')).toBeInTheDocument();
    expect(await screen.findByText(/^Nothing to chart yet/)).toBeInTheDocument();
    expect(screen.getByText('No open obstacles.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Partners' }));
    expect(screen.getByText('No partners yet.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Reviews' }));
    expect(screen.getByText('No daily or weekly reviews logged yet.')).toBeInTheDocument();
  });

  it('shows only the getting-started steps on a brand new account', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue(empty);
    renderPage(<DashboardPage />);
    expect(await screen.findByRole('heading', { name: 'Get started' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create a vision area' })).toHaveAttribute('href', '/vision-areas?create=area');
    expect(screen.queryByText('Overdue Tasks')).not.toBeInTheDocument();
    expect(screen.queryByText('Next up')).not.toBeInTheDocument();
  });

  it('keeps the getting-started steps above the figures until the first dream has goals', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, activeGoals: 0 });
    renderPage(<DashboardPage />);
    expect(await screen.findByRole('heading', { name: 'Get started' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the Vision Map' })).toHaveAttribute('href', '/vision-map');
    expect(screen.getByText('Overdue Tasks')).toBeInTheDocument();
  });

  it('scopes the dashboard to one vision area, and carries that scope into the links', async () => {
    renderPage(<DashboardPage />, { route: '/?visionAreaId=1' });
    await screen.findByText('Overdue Tasks');
    expect(dashboardApi.getDashboardSummary).toHaveBeenCalledWith('token', '1', expect.any(String), expect.any(String));
    expect(within(pressure()).getByText('Due this month').closest('a')?.getAttribute('href')).toMatch(/&visionAreaId=1$/);
    expect(within(pressure()).getByText('Overdue Tasks').closest('a')).toHaveAttribute('href', '/tasks?overdue=true&visionAreaId=1');
  });

  it('changes the period to this year', async () => {
    renderPage(<DashboardPage />);
    await screen.findByText('Overdue Tasks');
    await userEvent.click(screen.getByRole('combobox', { name: 'Period' }));
    await userEvent.click(await screen.findByRole('option', { name: 'This year' }));
    const year = new Date().getFullYear();
    await waitFor(() => expect(dashboardApi.getDashboardSummary).toHaveBeenLastCalledWith('token', '', `${year}-01-01`, `${year}-12-31`));
    expect(await screen.findByText('Due this year')).toBeInTheDocument();
    expect(currentLocation()).toBe('/?period=year');
  });

  it('opens the task board to add a task', async () => {
    renderPage(<DashboardPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'New Task' }));
    expect(currentLocation()).toBe('/tasks?new=true');
  });

  it('has one solid button: New Task when no task is waiting to start (FR-78-08)', async () => {
    renderPage(<DashboardPage />);
    await screen.findByText('Overdue Tasks');
    expect(screen.queryByRole('button', { name: 'Start next task' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New Task' })).toHaveClass('MuiButton-contained');
  });

  it('starts the next task that has not been started, and makes New Task an outline button (D-78-2)', async () => {
    const draft = aTask({ id: 3, title: 'Draft the questionnaire', dueDate: '2099-02-01', priority: 'MEDIUM', status: 'NOT_STARTED', progressPercent: 0 });
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, nextUpTasks: [ethics, pubmed, draft] });
    vi.mocked(taskApi.updateTaskStatus).mockResolvedValue({ ...draft, status: 'IN_PROGRESS' });
    renderPage(<DashboardPage />);
    const start = await screen.findByRole('button', { name: 'Start next task' });
    expect(start).toHaveClass('MuiButton-contained');
    expect(screen.getByRole('button', { name: 'New Task' })).toHaveClass('MuiButton-outlined');
    await userEvent.click(start);
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 3, 'IN_PROGRESS');
    expect(await screen.findByText('Task started: Draft the questionnaire')).toBeInTheDocument();
  });

  it('shows why the dashboard could not load, with a way to try again', async () => {
    vi.mocked(dashboardApi.getDashboardSummary).mockRejectedValueOnce(new Error('Server unavailable'));
    renderPage(<DashboardPage />);
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Get started' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Overdue Tasks')).toBeInTheDocument();
  });

  it('celebrates once when a goal has been completed since the last visit (DA-FR-14)', async () => {
    window.localStorage.setItem('vms.v25.completedGoals.1', '1');
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, goalsByStatus: { ...known.goalsByStatus, COMPLETED: 2 } });
    renderPage(<DashboardPage />);
    expect(await screen.findByText('A goal is complete. One step closer to your dream.')).toBeInTheDocument();
    expect(window.localStorage.getItem('vms.v25.completedGoals.1')).toBe('2');
  });

  it('does not celebrate on a first visit or in a scoped view', async () => {
    window.localStorage.removeItem('vms.v25.completedGoals.1');
    vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({ ...known, goalsByStatus: { COMPLETED: 4 } });
    const { unmount } = renderPage(<DashboardPage />);
    await screen.findByText('Overdue Tasks');
    expect(screen.queryByText('A goal is complete. One step closer to your dream.')).not.toBeInTheDocument();
    unmount();

    window.localStorage.setItem('vms.v25.completedGoals.1', '1');
    renderPage(<DashboardPage />, { route: '/?visionAreaId=1' });
    await screen.findByText('Overdue Tasks');
    expect(screen.queryByText('A goal is complete. One step closer to your dream.')).not.toBeInTheDocument();
    window.localStorage.removeItem('vms.v25.completedGoals.1');
  });

  it('keeps the layout while loading, and says so calmly after ten seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(dashboardApi.getDashboardSummary).mockReturnValue(new Promise(() => undefined));
    renderPage(<DashboardPage />);
    expect(await screen.findByRole('region', { name: 'Next up' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Still loading…')).not.toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await screen.findByText('Still loading…')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('shows the dashboard in Khmer (COV-NFR-08)', async () => {
    setCurrentLanguage('km');
    renderPage(<DashboardPage />);
    expect(await screen.findByText('កិច្ចការហួសកំណត់')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'ថ្ងៃនេះ' })).toBeInTheDocument();
  });

  it('has one reminders line instead of the settings card, at every width (D-89-1)', async () => {
    openTopics('habits');
    renderPage(<DashboardPage />);
    expect(await screen.findByRole('link', { name: 'Reminders · Change' })).toHaveAttribute('href', '/settings/account#reminders');
    expect(screen.queryByLabelText('Send reminders to')).not.toBeInTheDocument();
  });

  describe('on a phone and a tablet (V89)', () => {
    const draft = aTask({ id: 3, code: 'T-003', title: 'Draft the questionnaire', dueDate: '2099-02-01', priority: 'MEDIUM', status: 'NOT_STARTED', progressPercent: 0 });
    const streamline = { openReviews: 1, cutThisQuarter: 0, addedBackThisQuarter: 0, medianCycleDays: null, cycleTrend: [], nudge: null };

    beforeEach(() => {
      window.sessionStorage.clear();
      stubScreen(360);
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue({
        ...known, nextUpTasks: [ethics, pubmed, draft], energyBudget: { charge: 0, neutral: 5, drain: 0, net: 0 }, gratitude: { countThisWeek: 1, recent: [] },
        streamline: streamline as never,
      });
      vi.mocked(accountApi.getProgressMetrics).mockResolvedValue({ metrics: [
        { id: 'a', label: 'Dreams written and ranked', value: '1', target: 'At least 1', met: true },
        { id: 'b', label: 'Milestones reached', value: '0', target: 'At least 1', met: false },
      ] } as never);
    });

    it('has one solid button, Start next task, inside Next up, named with its task (FR-89-06)', async () => {
      const { container } = renderPage(<DashboardPage />);
      const card = await screen.findByRole('region', { name: 'Next up' });
      const start = await within(card).findByRole('button', { name: 'Start next task: Draft the questionnaire' });
      expect([...container.querySelectorAll('.MuiButton-contained')]).toEqual([start]);
      vi.mocked(taskApi.updateTaskStatus).mockResolvedValue({ ...draft, status: 'IN_PROGRESS' });
      await userEvent.click(start);
      expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 3, 'IN_PROGRESS');
    });

    it('has no solid button when no task waits, and + opens a new task (FR-89-01, FR-89-06)', async () => {
      vi.mocked(dashboardApi.getDashboardSummary).mockResolvedValue(known);
      const { container } = renderPage(<DashboardPage />);
      await screen.findByText('Submit ethics form');
      expect(container.querySelector('.MuiButton-contained')).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'New Task' }));
      expect(currentLocation()).toBe('/tasks?new=true');
    });

    it('filters from a sheet: a count, a chip, the address, and Clear (AC-89-03)', async () => {
      renderPage(<DashboardPage />);
      await screen.findByText('Submit ethics form');
      await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
      const sheet = await screen.findByRole('dialog', { name: 'Filters' });
      await userEvent.click(within(sheet).getByRole('combobox', { name: 'Vision Area' }));
      await userEvent.click(await screen.findByRole('option', { name: 'Career' }));
      await userEvent.click(within(sheet).getByRole('combobox', { name: 'Period' }));
      await userEvent.click(await screen.findByRole('option', { name: 'This quarter' }));
      expect(currentLocation()).toBe('/?visionAreaId=1&period=quarter');
      await userEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
      const button = await screen.findByRole('button', { name: 'Filters, 2 on' });
      await waitFor(() => expect(button).toHaveFocus());
      expect(within(button).getByText('2')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Career · This quarter' }));
      await userEvent.click(within(await screen.findByRole('dialog', { name: 'Filters' })).getByRole('button', { name: 'Clear' }));
      expect(currentLocation()).toBe('/');
    });

    it('opens the record of a Next up task from its title (FR-89-07)', async () => {
      renderPage(<DashboardPage />);
      await userEvent.click(await screen.findByRole('button', { name: /^Draft the questionnaire/ }));
      expect(await screen.findByText('Record 3')).toBeInTheDocument();
      expect(currentLocation()).toBe('/?open=3&openKind=task');
    });

    it('asks what went well, with the text before the category (FR-89-21)', async () => {
      openTopics('habits');
      renderPage(<DashboardPage />);
      const text = await screen.findByPlaceholderText('What went well?');
      const category = screen.getByRole('combobox', { name: 'Category' });
      expect(text.compareDocumentPosition(category) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('shows the Summary card and one link row to the tasks (FR-89-08, FR-89-09)', async () => {
      renderPage(<DashboardPage />);
      expect(await screen.findByRole('link', { name: 'Overdue Tasks, 2 (Late)' })).toHaveAttribute('href', '/tasks?overdue=true');
      expect(screen.getByText('42% overall')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '1 Critical · 4 High open View all tasks' })).toHaveAttribute('href', '/tasks');
    });

    it('puts the menus back in the header on a tablet (FR-89-04, FR-89-24)', async () => {
      stubScreen(768);
      renderPage(<DashboardPage />);
      expect(await screen.findByRole('button', { name: 'Start next task' })).toHaveClass('MuiButton-contained');
      expect(screen.getByRole('combobox', { name: 'Period' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Filters' })).not.toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Summary' })).toBeInTheDocument();
    });
  });
});
