import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDailyPlan, getTodayPreferences, saveDailyFocus, saveTodayPreferences } from '../api/dailyPlanApi';
import { getAiStatus } from '../api/aiApi';
import { listSlippingSteps, savePlanCapacity } from '../api/aiPlanApi';
import { listMyCoachComments } from '../api/cohortApi';
import { listFollowUps } from '../api/followUpApi';
import { getObstacle } from '../api/obstacleApi';
import { listSteps } from '../api/stepApi';
import { createTask, getTask, updateTask, updateTaskStatus } from '../api/taskApi';
import { ToastProvider } from '../context/ToastContext';
import type { DailyPlan, DailyPlanGroups, DailyPlanItem, TaskItem, VisionStep } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { addDaysIso } from '../components/today/todayModel';
import { TodayPage } from './TodayPage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { id: 5, fullName: 'Me' } }) }));
vi.mock('../context/ThemeModeContext', () => ({
  useThemeSettings: () => ({ settings: { highContrast: false }, resolvedMode: 'light' }),
}));
vi.mock('../api/dailyPlanApi', () => ({
  getDailyPlan: vi.fn(), saveAttitudeCheckIn: vi.fn(), saveDailyFocus: vi.fn(),
  getTodayPreferences: vi.fn(), saveTodayPreferences: vi.fn(),
}));
vi.mock('../api/habitApi', () => ({ archiveHabit: vi.fn(), createHabit: vi.fn(), setHabitChecked: vi.fn(), restoreHabit: vi.fn() }));
vi.mock('../api/stepApi', () => ({ updateStepStatus: vi.fn(), getStep: vi.fn(), updateStep: vi.fn(), listSteps: vi.fn() }));
vi.mock('../api/taskApi', () => ({ updateTaskStatus: vi.fn(), getTask: vi.fn(), updateTask: vi.fn(), createTask: vi.fn() }));
// V71 (FR-71-09): the progress line reads the dashboard.
vi.mock('../api/dashboardApi', () => ({ getDashboardSummary: vi.fn().mockResolvedValue({ visionAreaProgress: [] }) }));
vi.mock('../api/followUpApi', () => ({ listFollowUps: vi.fn().mockResolvedValue([]) }));
vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../api/aiPlanApi', () => ({ listSlippingSteps: vi.fn(), savePlanCapacity: vi.fn() }));
vi.mock('../api/cohortApi', () => ({ listMyCoachComments: vi.fn() }));
vi.mock('../api/blockApi', () => ({ markBlocked: vi.fn() }));
vi.mock('../api/obstacleApi', () => ({ getObstacle: vi.fn() }));
vi.mock('../api/reviewApi', () => ({ createReview: vi.fn(), getReview: vi.fn(), updateReview: vi.fn() }));
vi.mock('../components/obstacles/GetHelpDialog', () => ({
  GetHelpDialog: ({ obstacle }: { obstacle: { title: string } }) => <div data-testid="get-help">Get help for {obstacle.title}</div>,
}));
vi.mock('../components/ai/NextStepCard', () => ({ NextStepCard: () => null }));
vi.mock('../components/ai/SlippingStepsCard', () => ({ SlippingStepsCard: () => null }));
vi.mock('../components/common/CoachCommentsCard', () => ({ CoachCommentsCard: () => null }));
vi.mock('../components/record-detail/RecordDetail', () => ({
  RecordDetail: ({ kind, id }: { kind: string; id: number }) => <div data-testid="record-drawer">{kind} {id}</div>,
}));

const TODAY = localDateIso();
const base = { owner: 'Me', overdue: false, dreamId: 1, dreamTitle: 'Own a home', progressPercent: 0 };
const details = (more: Partial<NonNullable<DailyPlanItem['details']>> = {}) => ({ helpers: 0, helpersAsked: 0, ...more });

const due: DailyPlanItem = { ...base, kind: 'TASK', id: 7, code: 'T-007', title: 'Call the bank', priority: 'CRITICAL', dueDate: TODAY, status: 'NOT_STARTED', details: details({ estimatedHours: 4 }) };
const late: DailyPlanItem = { ...base, kind: 'TASK', id: 8, code: 'T-008', title: 'Sort receipts', priority: 'LOW', dueDate: addDaysIso(TODAY, -2), status: 'NOT_STARTED', overdue: true, details: details({ estimatedHours: 3 }) };
const stuck: DailyPlanItem = { ...base, kind: 'TASK', id: 11, code: 'T-011', title: 'Get the guarantor letter', priority: 'HIGH', dueDate: addDaysIso(TODAY, -9), status: 'BLOCKED', overdue: true,
  details: details({ blockerReason: 'The bank wants a guarantor', helpers: 2, helpersAsked: 1, obstacleId: 55 }) };
const waiting: DailyPlanItem = { ...base, kind: 'STEP', id: 12, code: 'S-012', title: 'Valuation report', priority: 'MEDIUM', dueDate: addDaysIso(TODAY, 1), status: 'WAITING',
  details: details({ nextAction: 'Ask Sok for the report', followUpDate: addDaysIso(TODAY, 2), followUpMessageId: 90 }) };
const started: DailyPlanItem = { ...base, kind: 'TASK', id: 13, code: 'T-013', title: 'Read the contract', priority: 'MEDIUM', dueDate: addDaysIso(TODAY, 4), status: 'IN_PROGRESS', progressPercent: 30,
  details: details({ startedOn: addDaysIso(TODAY, -1) }) };
const soon: DailyPlanItem = { ...base, kind: 'TASK', id: 14, code: 'T-014', title: 'Book the notary', priority: 'MEDIUM', dueDate: addDaysIso(TODAY, 3), status: 'NOT_STARTED', details: details() };

const groups = (more: Partial<DailyPlanGroups> = {}): DailyPlanGroups => ({
  focus: [], focusDone: 0, focusTotal: 0, stuck: [stuck], waiting: [waiting], inProgress: [started], comingUp: [soon], ...more,
});

const plan = (more: Partial<DailyPlan> = {}): DailyPlan => ({
  date: TODAY,
  items: [due, late],
  late: [late],
  dueToday: [due],
  doneToday: [],
  nextDue: null,
  dailyReviewId: null,
  attitude: null,
  habits: [],
  weeklyReviewDue: false,
  lastWeeklyReviewDate: null,
  undatedStepCount: 0,
  groups: groups(),
  load: { plannedHours: 7, unestimated: 0, dailyHours: 3 },
  week: [],
  focusPlanned: false,
  yesterdayFocus: [],
  ...more,
});

function renderPage() {
  return render(<MemoryRouter><ToastProvider><TodayPage /></ToastProvider></MemoryRouter>);
}

describe('TodayPage (V55)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    vi.mocked(getDailyPlan).mockResolvedValue(plan());
    vi.mocked(listFollowUps).mockResolvedValue([]);
    vi.mocked(getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
    vi.mocked(listSlippingSteps).mockResolvedValue([]);
    vi.mocked(listMyCoachComments).mockResolvedValue([]);
    vi.mocked(getTodayPreferences).mockResolvedValue({ hiddenBlocks: [], startOnToday: false });
    vi.mocked(saveDailyFocus).mockResolvedValue(undefined);
  });

  it('shows each item once, Stuck and Waiting outside the to-do count (FR-55-03 to FR-55-05)', async () => {
    renderPage();

    const summary = await screen.findByTestId('day-summary');
    expect(summary).toHaveTextContent('1 to do');
    expect(summary).toHaveTextContent('1 late');
    expect(summary).toHaveTextContent('1 stuck');
    expect(summary).toHaveTextContent('1 waiting');

    // FR-71-05: Stuck and Waiting wait behind one Needs you line.
    const needs = screen.getByTestId('needs-you');
    expect(needs).toHaveTextContent('Needs you: 1 is stuck · 1 is waiting on others');
    await userEvent.click(within(needs).getByRole('button', { name: 'Review them' }));
    const stuckGroup = screen.getByRole('region', { name: 'Stuck (1)' });
    expect(stuckGroup).toHaveTextContent('The bank wants a guarantor');
    expect(stuckGroup).toHaveTextContent('2 helpers · 1 asked');
    expect(stuckGroup).toHaveTextContent('Late since');

    const waitingGroup = screen.getByRole('region', { name: 'Waiting on others (1)' });
    expect(waitingGroup).toHaveTextContent('Next: Ask Sok for the report');
    expect(waitingGroup).toHaveTextContent('Follow up');

    // BR-55-08: In progress and Coming up are folded with a count.
    const inProgress = screen.getByRole('button', { name: '1 in progress' });
    expect(screen.queryByText('Read the contract')).not.toBeInTheDocument();
    await userEvent.click(inProgress);
    expect(screen.getByTestId('today-row-TASK-13')).toHaveTextContent('Started');
    expect(screen.getByTestId('today-row-TASK-13')).toHaveTextContent('30% done');
    expect(screen.getByRole('button', { name: '1 coming up this week' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens Get help with the obstacle, and Unblock offers Undo (FR-55-04)', async () => {
    vi.mocked(getObstacle).mockResolvedValue({ id: 55, title: 'Need a guarantor' } as never);
    vi.mocked(updateTaskStatus).mockResolvedValue({} as TaskItem);
    renderPage();

    await userEvent.click(within(await screen.findByTestId('needs-you')).getByRole('button', { name: 'Review them' }));
    const stuckGroup = screen.getByRole('region', { name: 'Stuck (1)' });
    await userEvent.click(within(stuckGroup).getByRole('button', { name: 'Get help' }));
    expect(await screen.findByTestId('get-help')).toHaveTextContent('Need a guarantor');
    expect(getObstacle).toHaveBeenCalledWith('token', 55);

    await userEvent.click(within(stuckGroup).getByRole('button', { name: 'Unblock' }));
    await waitFor(() => expect(updateTaskStatus).toHaveBeenCalledWith('token', 11, 'IN_PROGRESS'));
    // It was late, so it moves to Late (or becomes the next step, D-71-2).
    const lateText = `${screen.getByTestId('next-step').textContent} ${screen.getByRole('region', { name: 'Late (1)' }).textContent}`;
    expect(lateText).toContain('Get the guarantor letter');
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(updateTaskStatus).toHaveBeenCalledWith('token', 11, 'BLOCKED'));
    expect(await screen.findByRole('region', { name: 'Stuck (1)' })).toBeInTheDocument();
  });

  it('starts a coming-up item early, moving it to In progress with Undo (FR-55-02, AC-55-04)', async () => {
    vi.mocked(updateTaskStatus).mockResolvedValue({} as TaskItem);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: '1 coming up this week' }));
    await userEvent.click(within(screen.getByTestId('today-row-TASK-14')).getByRole('button', { name: 'Start early' }));
    await waitFor(() => expect(updateTaskStatus).toHaveBeenCalledWith('token', 14, 'IN_PROGRESS'));
    expect(screen.getByRole('button', { name: '2 in progress' })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(updateTaskStatus).toHaveBeenCalledWith('token', 14, 'NOT_STARTED'));
  });

  it('invites to plan the day, and Not today hides it for the day (FR-55-06, AC-55-06)', async () => {
    renderPage();

    const invite = await screen.findByTestId('plan-invite');
    expect(invite).toHaveTextContent('Plan your day · 1 minute');
    await userEvent.click(within(invite).getByRole('button', { name: 'Not today' }));
    expect(screen.queryByTestId('plan-invite')).not.toBeInTheDocument();
    expect(window.localStorage.getItem('vms.today.planInviteHidden')).toBe(TODAY);
  });

  it("plans the day: yesterday's focus first, three at most, saved in order (FR-55-06, AC-55-07 to AC-55-09)", async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(plan({ yesterdayFocus: [{ kind: 'TASK', id: 8, title: 'Sort receipts' }] }));
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Plan my day' }));
    const dialog = await screen.findByRole('dialog', { name: 'Plan my day' });
    expect(within(dialog).getByRole('checkbox', { name: /Sort receipts/ })).toBeChecked();
    expect(dialog).toHaveTextContent('1 of 3 picked');

    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Call the bank/ }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Book the notary/ }));
    expect(dialog).toHaveTextContent('You can pick up to three.');
    // V66 (GS-FR-16, BR-04): a fourth pick explains the limit and offers to replace one; keeping the three changes nothing.
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Read the contract/ }));
    const full = within(dialog).getByRole('alertdialog', { name: 'Your top 3 is full' });
    expect(within(full).getByRole('button', { name: /Replace "Call the bank"/ })).toBeInTheDocument();
    await userEvent.click(within(full).getByRole('button', { name: 'Keep my three' }));
    expect(within(dialog).getByRole('checkbox', { name: /Read the contract/ })).not.toBeChecked();
    // Does it fit? 3 h + 4 h + no estimate against 3 h a day.
    expect(dialog).toHaveTextContent('Your focus is about 7 h · you have about 3 h a day.');
    expect(dialog).toHaveTextContent('1 item without an estimate');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Start my day' }));
    await waitFor(() => expect(saveDailyFocus).toHaveBeenCalledWith('token', TODAY, [
      { kind: 'TASK', id: 8 }, { kind: 'TASK', id: 7 }, { kind: 'TASK', id: 14 },
    ]));
  });

  it('shows Focus first with its count, why line and Change, and the done line (FR-55-07, FR-55-10)', async () => {
    const focusItem = { ...due, details: details({ estimatedHours: 4, dreamWhy: 'A safe place for my family.\nMore text.' }) };
    vi.mocked(getDailyPlan).mockResolvedValue(plan({
      focusPlanned: true, dueToday: [], groups: groups({ focus: [focusItem], focusDone: 1, focusTotal: 2 }),
    }));
    vi.mocked(updateTaskStatus).mockResolvedValue({} as TaskItem);
    renderPage();

    // D-71-2: the Focus item is the next step; the Focus group keeps its count and Change.
    const next = await screen.findByTestId('next-step');
    expect(next).toHaveTextContent('Call the bank');
    expect(within(next).getByTestId('next-step-why')).toHaveTextContent('For Own a home: A safe place for my family.');
    const focus = screen.getByRole('region', { name: 'Focus (0)' });
    expect(focus).toHaveTextContent('1 of 2 done');
    expect(screen.queryByTestId('plan-invite')).not.toBeInTheDocument();
    expect(within(focus).getByRole('button', { name: 'Change' })).toBeInTheDocument();

    await userEvent.click(within(next).getByRole('button', { name: 'Mark done: Call the bank' }));
    expect(await screen.findByText('Focus done. Anything else is a bonus.')).toBeInTheDocument();
  });

  it('hides the why line when Customise Today says so (FR-55-12)', async () => {
    const focusItem = { ...due, details: details({ dreamWhy: 'A safe place' }) };
    vi.mocked(getDailyPlan).mockResolvedValue(plan({ focusPlanned: true, dueToday: [], groups: groups({ focus: [focusItem], focusTotal: 1 }) }));
    vi.mocked(getTodayPreferences).mockResolvedValue({ hiddenBlocks: ['WHY', 'HABITS', 'CHECK_IN'], startOnToday: false });
    renderPage();

    await screen.findByTestId('next-step');
    await waitFor(() => expect(screen.queryByTestId('next-step-why')).not.toBeInTheDocument());
    expect(screen.queryByTestId('why-line')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Habits' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Check-in' })).not.toBeInTheDocument();
  });

  it('shows the load and moves the lowest priority first (FR-55-08, AC-55-11, AC-55-12)', async () => {
    vi.mocked(getTask).mockResolvedValue({ id: 8, stepId: 2, title: 'Sort receipts', owner: 'Me', priority: 'LOW', dueDate: late.dueDate, status: 'NOT_STARTED', progressPercent: 0 } as TaskItem);
    vi.mocked(updateTask).mockResolvedValue({} as TaskItem);
    renderPage();

    const load = await screen.findByTestId('day-load');
    expect(load).toHaveTextContent('About 7 h planned today · you have about 3 h a day');
    expect(load).toHaveTextContent('More than you have today.');
    await userEvent.click(within(load).getByRole('button', { name: 'Move some' }));
    const dialog = await screen.findByRole('dialog', { name: 'Move some' });
    const rows = within(dialog).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Sort receipts');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Move Sort receipts to tomorrow' }));
    await waitFor(() => expect(updateTask).toHaveBeenCalledWith('token', 8, expect.objectContaining({ dueDate: addDaysIso(TODAY, 1) })));
    await waitFor(() => expect(load).toHaveTextContent('About 4 h planned today'));
  });

  it('asks for hours a week when none is set, and saves them here (FR-55-08, AC-55-13)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(plan({ load: { plannedHours: 7, unestimated: 0, dailyHours: null } }));
    vi.mocked(savePlanCapacity).mockResolvedValue({ hoursPerWeek: 15, planned: [] });
    renderPage();

    const load = await screen.findByTestId('day-load');
    expect(load).toHaveTextContent('Set your hours a week to see if the day fits');
    await userEvent.click(within(load).getByRole('button', { name: 'Set hours a week' }));
    await userEvent.type(within(load).getByRole('spinbutton', { name: 'Hours a week' }), '15');
    await userEvent.click(within(load).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(savePlanCapacity).toHaveBeenCalledWith('token', 15));
    expect(await within(load).findByText(/you have about 3 h a day/)).toBeInTheDocument();
  });

  it('adds a task to today under a step, and to the focus (FR-55-09, AC-55-14, AC-55-15)', async () => {
    vi.mocked(listSteps).mockResolvedValue([
      { id: 2, code: 'S-002', title: 'Prepare the loan file', goalId: 1, status: 'IN_PROGRESS', archived: false, updatedAt: '2026-12-10T00:00:00Z' } as VisionStep,
      { id: 3, code: 'S-003', title: 'Find a notary', goalId: 1, status: 'NOT_STARTED', archived: false, updatedAt: '2026-12-01T00:00:00Z' } as VisionStep,
    ]);
    vi.mocked(createTask).mockResolvedValue({ id: 99, title: 'Print the payslips' } as TaskItem);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Add to today' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add to today' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Title/ }), 'Print the payslips');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    expect(within(dialog).getByText('Choose the step this belongs to.')).toBeInTheDocument();
    expect(createTask).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('combobox', { name: /Step/ }));
    expect(screen.getByText('Recent steps')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('option', { name: 'S-002 · Prepare the loan file' }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Add to my focus' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(createTask).toHaveBeenCalledWith('token', expect.objectContaining({
      stepId: 2, title: 'Print the payslips', owner: 'Me', priority: 'MEDIUM', dueDate: TODAY, status: 'NOT_STARTED',
    })));
    await waitFor(() => expect(saveDailyFocus).toHaveBeenCalledWith('token', TODAY, [{ kind: 'TASK', id: 99 }]));
  });

  it('shows This week with done counts and closed days, and a past day opens its list (FR-55-11, AC-55-18)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(plan({
      week: [
        { date: addDaysIso(TODAY, -1), done: 4, closed: false, items: [{ kind: 'TASK', id: 1, title: 'Paid the deposit' }] },
        { date: TODAY, done: 0, closed: true, items: [] },
        { date: addDaysIso(TODAY, 1), done: 0, closed: false, items: [] },
      ],
    }));
    renderPage();

    const week = await screen.findByTestId('week-strip');
    expect(week).toHaveTextContent('This week: 4 done · 1 days closed');
    await userEvent.click(within(week).getByRole('button', { name: /: 4 done/ }));
    expect(week).toHaveTextContent('Paid the deposit');
    expect(within(week).getByRole('button', { name: /, day closed/ })).toBeInTheDocument();
  });

  it('saves Customise Today on the server and hides the block (FR-55-12, FR-55-13)', async () => {
    vi.mocked(saveTodayPreferences).mockResolvedValue({ hiddenBlocks: ['HABITS'], startOnToday: true });
    renderPage();

    await screen.findByTestId('day-summary');
    expect(screen.getByRole('region', { name: 'Habits' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Customise Today' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customise Today' });
    await userEvent.click(within(dialog).getByRole('switch', { name: 'Habits' }));
    await userEvent.click(within(dialog).getByRole('switch', { name: /Start on Today/ }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(saveTodayPreferences).toHaveBeenCalledWith('token', { hiddenBlocks: ['HABITS'], startOnToday: true }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Habits' })).not.toBeInTheDocument());
    expect(window.localStorage.getItem('vms.today.startOnToday.5')).toBe('1');
  });

  it('plans the day on a phone, one part per screen with Next (FR-55-15, AC-55-19)', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width:599.95px'), media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    try {
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Plan my day' }));
      const dialog = await screen.findByRole('dialog', { name: 'Plan my day' });
      expect(dialog).toHaveTextContent('1. Your day at a glance');
      expect(dialog).toHaveTextContent('1 stuck and 1 waiting on others are not on this list.');
      expect(dialog).not.toHaveTextContent('2. Pick up to 3');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
      await userEvent.click(within(dialog).getByRole('checkbox', { name: /Call the bank/ }));
      await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
      expect(dialog).toHaveTextContent('3. Does it fit?');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Start my day' }));
      await waitFor(() => expect(saveDailyFocus).toHaveBeenCalledWith('token', TODAY, [{ kind: 'TASK', id: 7 }]));
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
