import { listCommunicationMessages } from '../api/communicationApi';
import { listFollowUps } from '../api/followUpApi';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDailyPlan, getTodayPreferences, saveAttitudeCheckIn } from '../api/dailyPlanApi';
import { getAiStatus } from '../api/aiApi';
import { listSlippingSteps } from '../api/aiPlanApi';
import { listMyCoachComments } from '../api/cohortApi';
import { markBlocked } from '../api/blockApi';
import { archiveObstacle, getObstacle } from '../api/obstacleApi';
import { archiveHabit, restoreHabit } from '../api/habitApi';
import { getReminderDevices } from '../api/reminderDeviceApi';
import { createReview } from '../api/reviewApi';
import { getStep, updateStep, updateStepStatus } from '../api/stepApi';
import { getTask, updateTask, updateTaskStatus } from '../api/taskApi';
import { ArchiveProvider } from '../context/ArchiveContext';
import { ToastProvider } from '../context/ToastContext';
import type { DailyPlan, DailyPlanItem, TaskItem, VisionStep } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { addDaysIso, nextMondayIso } from '../components/today/todayModel';
import { TodayPage } from './TodayPage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { fullName: 'Me' } }) }));
// BRD 102.2: the one setting a test changes.
const theme = vi.hoisted(() => ({ style: 'modern' }));
vi.mock('../context/ThemeModeContext', () => ({
  useThemeSettings: () => ({ settings: { highContrast: false, interfaceStyle: theme.style }, resolvedMode: 'light' }),
}));
vi.mock('../api/dailyPlanApi', () => ({
  getDailyPlan: vi.fn(), saveAttitudeCheckIn: vi.fn(), saveDailyFocus: vi.fn(),
  getTodayPreferences: vi.fn(), saveTodayPreferences: vi.fn(),
}));
vi.mock('../api/habitApi', () => ({ archiveHabit: vi.fn(), createHabit: vi.fn(), setHabitChecked: vi.fn(), restoreHabit: vi.fn() }));
vi.mock('../api/stepApi', () => ({ updateStepStatus: vi.fn(), getStep: vi.fn(), updateStep: vi.fn() }));
vi.mock('../api/taskApi', () => ({ updateTaskStatus: vi.fn(), getTask: vi.fn(), updateTask: vi.fn() }));
vi.mock('../api/followUpApi', () => ({ listFollowUps: vi.fn().mockResolvedValue([]) }));
vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../api/aiPlanApi', () => ({ listSlippingSteps: vi.fn() }));
vi.mock('../api/cohortApi', () => ({ listMyCoachComments: vi.fn() }));
vi.mock('../api/blockApi', () => ({ markBlocked: vi.fn() }));
vi.mock('../api/obstacleApi', () => ({ getObstacle: vi.fn(), archiveObstacle: vi.fn() }));
vi.mock('../api/reminderDeviceApi', () => ({ getReminderDevices: vi.fn() }));
vi.mock('../api/reviewApi', () => ({ createReview: vi.fn(), getReview: vi.fn(), updateReview: vi.fn() }));
vi.mock('../components/obstacles/GetHelpWindow', () => ({
  GetHelpWindow: ({ obstacle }: { obstacle: { obstacleType: string } }) => <div data-testid="get-help">Get help for {obstacle.obstacleType}</div>,
}));
vi.mock('../api/communicationApi', () => ({ listCommunicationMessages: vi.fn() }));
vi.mock('../components/ai/NextStepCard', () => ({
  NextStepCard: ({ onPick }: { onPick: (kind: string, id: number) => void }) => (
    <button type="button" onClick={() => onPick('TASK', 7)}>Pick Call the bank</button>
  ),
}));
vi.mock('../components/ai/SlippingStepsCard', () => ({ SlippingStepsCard: () => <div>Rescue panel</div> }));
vi.mock('../components/common/CoachCommentsCard', () => ({ CoachCommentsCard: () => <div>Coach comments</div> }));
vi.mock('../components/record-detail/RecordDetail', () => ({
  RecordDetail: ({ kind, id }: { kind: string; id: number }) => <div data-testid="record-drawer">{kind} {id}</div>,
}));

const TODAY = localDateIso();

const task: DailyPlanItem = { kind: 'TASK', id: 7, code: 'T-007', title: 'Call the bank', owner: 'Me', priority: 'CRITICAL', dueDate: TODAY, status: 'NOT_STARTED', overdue: false, dreamId: 1, dreamTitle: 'Own a home', progressPercent: 40 };
const lateStep: DailyPlanItem = { kind: 'STEP', id: 3, code: 'S-003', title: 'Compare loans', owner: 'Dara', priority: 'HIGH', dueDate: addDaysIso(TODAY, -3), status: 'IN_PROGRESS', overdue: true, dreamId: 1, dreamTitle: 'Own a home', progressPercent: 0 };
const doneTask: DailyPlanItem = { ...task, id: 9, code: 'T-009', title: 'Open an account', status: 'COMPLETED' };

const plan: DailyPlan = {
  date: TODAY,
  items: [task, lateStep],
  late: [lateStep],
  dueToday: [task],
  doneToday: [doneTask],
  nextDue: null,
  dailyReviewId: null,
  attitude: null,
  habits: [],
  weeklyReviewDue: true,
  lastWeeklyReviewDate: null,
  undatedStepCount: 0,
};

function renderPage() {
  return render(<MemoryRouter><ToastProvider><ArchiveProvider><TodayPage /></ArchiveProvider></ToastProvider></MemoryRouter>);
}

describe('TodayPage (V52)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    theme.style = 'modern';
    window.localStorage.clear();
    vi.mocked(getDailyPlan).mockResolvedValue(plan);
    vi.mocked(listFollowUps).mockResolvedValue([]);
    vi.mocked(getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
    vi.mocked(listSlippingSteps).mockResolvedValue([]);
    vi.mocked(getReminderDevices).mockResolvedValue({ nowhere: false, notArriving: false } as never);
    vi.mocked(listMyCoachComments).mockResolvedValue([]);
    vi.mocked(getTodayPreferences).mockResolvedValue({ hiddenBlocks: [], startOnToday: false });
  });

  it('heads Today with the Orbit banner, one heading and the reminders open (BRD 102.2)', async () => {
    theme.style = 'orbit';
    renderPage();

    const hero = await screen.findByTestId('today-hero');
    await waitFor(() => expect(hero).toHaveTextContent('1 to do'));
    expect(hero).toHaveTextContent('1 late');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByTestId('day-summary')).not.toBeInTheDocument();
    expect(screen.getByTestId('today-notices')).toBeInTheDocument();
  });

  it('puts the day summary first, then the late and due-today groups (FR-52-01, FR-52-04)', async () => {
    renderPage();

    const summary = await screen.findByTestId('day-summary');
    expect(summary).toHaveTextContent('1 to do');
    expect(summary).toHaveTextContent('1 late');
    expect(summary).toHaveTextContent('1 done');
    expect(screen.getByRole('region', { name: 'Late (1)' })).toHaveTextContent('Compare loans');
    expect(screen.getByRole('region', { name: 'Due today (1)' })).toHaveTextContent('Call the bank');
    expect(screen.getByText('3 days late')).toBeInTheDocument();
    // FR-52-05: the owner shows only when it is not the user.
    expect(screen.getByTestId('today-row-STEP-3')).toHaveTextContent('Dara');
    expect(screen.getByTestId('today-row-TASK-7')).not.toHaveTextContent('· Me');
  });

  it('shows this week\'s top 3 from last week\'s review in the plan area, with status in words (V81 FR-81-22)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, weekTopItems: [
      { kind: 'TASK', id: 7, code: 'T-007', title: 'Call the bank', status: 'IN_PROGRESS', done: false, archived: false },
      { kind: 'STEP', id: 3, code: 'S-003', title: 'Compare loans', status: 'COMPLETED', done: true, archived: false },
    ] });
    renderPage();
    const top = await screen.findByRole('region', { name: "This week's top 3" });
    expect(top.closest('[aria-labelledby="your-day-heading"]')).not.toBeNull();
    const lines = within(top).getAllByRole('listitem').map((line) => line.textContent);
    expect(lines).toEqual(['T-007 Call the bank · In progress', 'S-003 Compare loans · Done']);
    await userEvent.click(within(top).getByRole('button', { name: 'S-003 Compare loans' }));
    expect(await screen.findByTestId('record-drawer')).toHaveTextContent('step 3');
  });

  it('shows no top 3 without last week\'s review', async () => {
    renderPage();
    await screen.findByTestId('day-summary');
    expect(screen.queryByRole('region', { name: "This week's top 3" })).not.toBeInTheDocument();
  });

  it('keeps Done today folded until it is opened', async () => {
    renderPage();

    const toggle = await screen.findByRole('button', { name: 'Done today (1)' });
    expect(screen.queryByText('Open an account')).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(screen.getByText('Open an account')).toBeInTheDocument();
  });

  it('shows notices as one line each, three at most, and hides one for today (FR-52-03)', async () => {
    vi.mocked(listMyCoachComments).mockResolvedValue([{ id: 1, body: 'Well done', createdAt: '2026-12-01T00:00:00Z' } as never]);
    vi.mocked(listSlippingSteps).mockResolvedValue([{ stepId: 4 } as never, { stepId: 5 } as never]);
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, undatedStepCount: 2 });
    renderPage();

    const notices = await screen.findByTestId('today-notices');
    await waitFor(() => expect(notices).toHaveTextContent('Your coach wrote to you.'));
    await waitFor(() => expect(notices).toHaveTextContent('2 steps keep slipping.'));
    expect(notices).toHaveTextContent('Your weekly review is due');
    expect(notices).not.toHaveTextContent('2 steps have no date');
    await userEvent.click(within(notices).getByRole('button', { name: '1 more' }));
    expect(notices).toHaveTextContent('2 steps have no date, so they cannot appear here.');

    await userEvent.click(within(notices).getByRole('button', { name: /Hide for today: Your weekly review is due/ }));
    expect(notices).not.toHaveTextContent('Your weekly review is due');

    await userEvent.click(within(notices).getByRole('button', { name: 'Get ideas' }));
    expect(await screen.findByText('Rescue panel')).toBeInTheDocument();
  });

  it('ticks at once, moves the row to Done today and offers Undo (FR-52-06)', async () => {
    let finish: (value: unknown) => void = () => undefined;
    vi.mocked(updateTaskStatus).mockReturnValue(new Promise((resolve) => { finish = resolve; }) as never);
    // V100: Undo compares the task with what the tick made of it, so the server answers with the whole task.
    const open = { id: 7, stepId: 2, title: 'Call the bank', status: 'NOT_STARTED', progressPercent: 40 } as TaskItem;
    const done = { ...open, status: 'COMPLETED', progressPercent: 100 } as TaskItem;
    vi.mocked(getTask).mockResolvedValueOnce(open).mockResolvedValue(done);
    vi.mocked(updateTask).mockResolvedValue({} as TaskItem);
    renderPage();

    const box = await screen.findByRole('checkbox', { name: 'Complete Call the bank' });
    await userEvent.click(box);
    await userEvent.click(box);
    expect(screen.getByTestId('day-summary')).toHaveTextContent('2 done');
    expect(updateTaskStatus).toHaveBeenCalledTimes(1);
    expect(updateTaskStatus).toHaveBeenCalledWith('token', 7, 'COMPLETED');
    expect(getDailyPlan).toHaveBeenCalledTimes(1);

    await act(async () => finish(done));
    expect(await screen.findByText('Done: Call the bank')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));

    await waitFor(() => expect(updateTask).toHaveBeenCalledWith('token', 7, expect.objectContaining({ status: 'NOT_STARTED', progressPercent: 40 })));
    await waitFor(() => expect(screen.getByRole('region', { name: 'Due today (1)' })).toHaveTextContent('Call the bank'));
  });

  it('puts a refused tick back with the reason and Try again on the row (FR-52-09)', async () => {
    vi.mocked(updateStepStatus).mockRejectedValueOnce(new Error('A complex step must have at least one task before it can be completed.'));
    renderPage();

    await userEvent.click(await screen.findByRole('checkbox', { name: 'Complete Compare loans' }));

    const row = screen.getByTestId('today-row-STEP-3');
    expect(await within(row).findByText(/complex step must have at least one task/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Late (1)' })).toHaveTextContent('Compare loans');
    vi.mocked(updateStepStatus).mockResolvedValueOnce({} as VisionStep);
    await userEvent.click(within(row).getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(updateStepStatus).toHaveBeenCalledTimes(2));
  });

  it('moves a late step to next week and can undo it (FR-52-07)', async () => {
    const saved = { id: 3, goalId: 2, title: 'Compare loans', owner: 'Dara', sequenceNumber: 1, complex: false, priority: 'HIGH', targetDate: lateStep.dueDate, status: 'IN_PROGRESS' } as VisionStep;
    vi.mocked(getStep).mockResolvedValue(saved);
    vi.mocked(updateStep).mockResolvedValue(saved);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'More actions for Compare loans' }));
    // V111: the day is read again after a move, so the coming days are right.
    vi.mocked(getDailyPlan).mockResolvedValueOnce({ ...plan, late: [] });
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to next week' }));

    await waitFor(() => expect(updateStep).toHaveBeenCalledWith('token', 3, expect.objectContaining({ targetDate: nextMondayIso(TODAY) })));
    expect(screen.queryByRole('region', { name: /^Late/ })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(updateStep).toHaveBeenLastCalledWith('token', 3, expect.objectContaining({ targetDate: lateStep.dueDate })));
    expect(await screen.findByRole('region', { name: 'Late (1)' })).toBeInTheDocument();
  });

  it('starts an item from the row menu', async () => {
    vi.mocked(updateTaskStatus).mockResolvedValue({} as TaskItem);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'More actions for Call the bank' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Start' }));

    await waitFor(() => expect(updateTaskStatus).toHaveBeenCalledWith('token', 7, 'IN_PROGRESS'));
    expect(within(screen.getByTestId('today-row-TASK-7')).getByText('In progress')).toBeInTheDocument();
  });

  it("flags an item as blocked, needs a reason, then opens Get help with the kind chosen (FR-52-08)", async () => {
    vi.mocked(markBlocked).mockResolvedValue({ itemType: 'TASK', itemId: 7, obstacleId: 55, obstacleCreated: true });
    vi.mocked(getObstacle).mockResolvedValue({ id: 55, title: 'Need a partner', obstacleType: 'PARTNER' } as never);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'More actions for Call the bank' }));
    // V55 (FR-55-04): read again after saving, the item is under Stuck.
    const blocked = { ...task, status: 'BLOCKED' as const, details: { helpers: 0, helpersAsked: 0, blockerReason: 'The bank wants a guarantor', obstacleId: 55 } };
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, dueToday: [], groups: { focus: [], focusDone: 0, focusTotal: 0, stuck: [blocked], waiting: [], inProgress: [], comingUp: [] } });
    await userEvent.click(screen.getByRole('menuitem', { name: "I'm blocked" }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('button', { name: 'Mark as blocked' })).toBeDisabled();

    await userEvent.click(within(dialog).getByRole('combobox', { name: /What is missing/ }));
    const options = screen.getAllByRole('option').map((option) => option.textContent);
    expect(options).not.toContain('System');
    await userEvent.click(screen.getByRole('option', { name: 'Partner' }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Why is it blocked/ }), 'The bank wants a guarantor');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark as blocked' }));

    await waitFor(() => expect(markBlocked).toHaveBeenCalledWith('token', expect.objectContaining({ itemType: 'TASK', itemId: 7, obstacleType: 'PARTNER', reason: 'The bank wants a guarantor' })));
    expect(await screen.findByTestId('get-help')).toHaveTextContent('Get help for PARTNER');
    await waitFor(() => expect(screen.getByRole('region', { name: 'Stuck (1)' })).toHaveTextContent('The bank wants a guarantor'));
  });

  it('opens the record drawer from the title (FR-52-05)', async () => {
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Call the bank' }));
    expect(await screen.findByTestId('record-drawer')).toHaveTextContent('task 7');
  });

  it('offers Help me choose only with AI on, and a pick opens its drawer (FR-52-11)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ reason: 'ON' } as never);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Help me choose' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Pick Call the bank' }));
    expect(await screen.findByTestId('record-drawer')).toHaveTextContent('task 7');
  });

  it('shows the next due item on an empty day and starts it early (FR-52-16)', async () => {
    const next = { ...task, id: 8, title: 'Visit the house', dueDate: addDaysIso(TODAY, 2) };
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, items: [], late: [], dueToday: [], doneToday: [], nextDue: next });
    vi.mocked(updateTaskStatus).mockResolvedValue({} as TaskItem);
    renderPage();

    const empty = await screen.findByTestId('today-empty');
    expect(empty).toHaveTextContent('Nothing is due today.');
    expect(empty).toHaveTextContent('Next due: Visit the house');
    await userEvent.click(within(empty).getByRole('button', { name: 'Start it early' }));
    await waitFor(() => expect(updateTaskStatus).toHaveBeenCalledWith('token', 8, 'IN_PROGRESS'));
  });

  // V99 (FR-99-16, AC-99-08): Today knows whether there is a dream; the first one starts in the welcome block (TodayPage.v99.test.tsx).
  it('links to the plan when nothing is due and nothing is next', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, items: [], late: [], dueToday: [], doneToday: [] });
    renderPage();

    expect(await screen.findByRole('link', { name: 'Open the plan' })).toHaveAttribute('href', '/vision-map');
  });

  it('offers Catch up for many late items; after Not now, Move dates comes back (FR-71-09, FR-71-10, FR-52-20)', async () => {
    const many = Array.from({ length: 6 }, (_, index) => ({ ...lateStep, id: 100 + index, title: `Late ${index}` }));
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, late: many });
    renderPage();

    expect(await screen.findByText('6 items moved past their dates. Sort them one at a time?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Catch up' })).toBeInTheDocument();
    expect(screen.queryByText('Lots of late items? Move the ones that can wait.')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^Not now:/ }));
    expect(await screen.findByText('Lots of late items? Move the ones that can wait.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Catch up' })).not.toBeInTheDocument();
  });

  /** Marks "Call the bank" as blocked on Today, then presses Undo. */
  async function blockThenUndo(obstacleCreated: boolean, helpers: unknown[] = []) {
    vi.mocked(listCommunicationMessages).mockResolvedValue({ totalElements: 0 } as never);
    vi.mocked(markBlocked).mockResolvedValue({ itemType: 'TASK', itemId: 7, obstacleId: 55, obstacleCreated });
    vi.mocked(getObstacle).mockResolvedValue({ id: 55, title: 'No guarantor', obstacleType: 'PARTNER', helpers } as never);
    vi.mocked(archiveObstacle).mockResolvedValue(undefined);
    const open = { id: 7, stepId: 2, title: 'Call the bank', status: 'NOT_STARTED', progressPercent: 40 } as TaskItem;
    vi.mocked(getTask).mockResolvedValueOnce(open).mockResolvedValue({ ...open, status: 'BLOCKED', blockerReason: 'No guarantor' });
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'More actions for Call the bank' }));
    await userEvent.click(screen.getByRole('menuitem', { name: "I'm blocked" }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('combobox', { name: /What is missing/ }));
    await userEvent.click(screen.getByRole('option', { name: 'Partner' }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Why is it blocked/ }), 'No guarantor');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark as blocked' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(updateTask).toHaveBeenCalledWith('token', 7, expect.objectContaining({ status: 'NOT_STARTED', progressPercent: 40 })));
  }

  it("Undo of I'm blocked puts the task back and archives the obstacle it made (V100, FR-100-20)", async () => {
    await blockThenUndo(true);
    await waitFor(() => expect(archiveObstacle).toHaveBeenCalledWith('token', 55));
  });

  it("Undo of I'm blocked keeps an obstacle that was there before", async () => {
    await blockThenUndo(false);
    expect(await screen.findByText('Undone: Call the bank')).toBeInTheDocument();
    expect(archiveObstacle).not.toHaveBeenCalled();
  });

  it("Undo of I'm blocked keeps an obstacle that has a request on it by now (V106 FR-106-20)", async () => {
    await blockThenUndo(true, [{ helperId: 8 }]);
    expect(await screen.findByText('Undone: Call the bank')).toBeInTheDocument();
    expect(archiveObstacle).not.toHaveBeenCalled();
  });

  it('offers Catch up after three days away, and sorts one item at a time (FR-71-11, FR-71-12)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, daysSinceActivity: 4 });
    vi.mocked(updateStepStatus).mockResolvedValue({} as VisionStep);
    renderPage();

    expect(await screen.findByText('1 item moved past its date. Sort it now?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Catch up' }));
    const dialog = await screen.findByRole('dialog', { name: 'Catch up' });
    expect(within(dialog).getByText('1 of 1')).toBeInTheDocument();
    expect(within(dialog).getByText('Compare loans')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(updateStepStatus).toHaveBeenCalled());
    expect(await within(dialog).findByText('All sorted. Here is what changed:')).toBeInTheDocument();
    expect(within(dialog).getByText('1 done')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Back to Today' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Catch up' })).not.toBeInTheDocument());
  });

  it('opens Catch up from the return message, and nothing when no item is late (V87, FR-87-26)', async () => {
    window.history.replaceState(null, '', '/today?catchup=1');
    try {
      const first = renderPage();
      expect(await screen.findByRole('dialog', { name: 'Catch up' })).toBeInTheDocument();
      first.unmount();
      vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, items: [task], late: [] });
      renderPage();
      expect(await screen.findByText('Call the bank')).toBeInTheDocument();
      expect(screen.queryByRole('dialog', { name: 'Catch up' })).not.toBeInTheDocument();
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });

  it('says that the reminders do not arrive, in place of nowhere to go, and Not now hides it for a week (V118 FR-118-21)', async () => {
    vi.mocked(getReminderDevices).mockResolvedValue({ nowhere: true, notArriving: true } as never);
    const first = renderPage();
    expect(await screen.findByText('Your reminders do not arrive')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /See why/ })).toBeInTheDocument();
    expect(screen.queryByText(/nowhere to go/)).not.toBeInTheDocument();
    const notice = screen.getByText('Your reminders do not arrive').closest('li, [role=listitem], .MuiCardContent-root, div')!;
    const buttons = screen.getAllByRole('button', { name: /Not now/ });
    await userEvent.click(buttons.find((button) => notice.parentElement!.contains(button)) ?? buttons.at(-1)!);
    expect(screen.queryByText('Your reminders do not arrive')).not.toBeInTheDocument();
    first.unmount();

    const day = 24 * 60 * 60_000;
    const now = Date.now();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now + 6 * day);
    window.localStorage.removeItem('vms.today.hiddenNotices');
    vi.mocked(getReminderDevices).mockResolvedValue({ nowhere: false, notArriving: true } as never);
    const second = renderPage();
    await screen.findAllByText('Call the bank');
    expect(screen.queryByText('Your reminders do not arrive')).not.toBeInTheDocument();
    second.unmount();
    clock.mockReturnValue(now + 8 * day);
    renderPage();
    expect(await screen.findByText('Your reminders do not arrive')).toBeInTheDocument();
    clock.mockRestore();
  });

  it('does not offer Catch up for one late item on an active day (Q-71-02)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, daysSinceActivity: 0 });
    renderPage();
    expect(await screen.findAllByText('Compare loans')).not.toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Catch up' })).not.toBeInTheDocument();
  });

  it('saves the attitude score with its word, and a note on its own (FR-52-14)', async () => {
    vi.mocked(saveAttitudeCheckIn).mockResolvedValue({ id: 1, checkInDate: TODAY, score: null, note: 'Slow start' });
    renderPage();

    await userEvent.type(await screen.findByRole('textbox', { name: 'Attitude note' }), 'Slow start');
    await userEvent.tab();
    await waitFor(() => expect(saveAttitudeCheckIn).toHaveBeenCalledWith('token', TODAY, { score: undefined, note: 'Slow start' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();

    vi.mocked(saveAttitudeCheckIn).mockResolvedValue({ id: 1, checkInDate: TODAY, score: 4, note: 'Slow start' });
    await userEvent.click(screen.getByRole('button', { name: '4 Good' }));
    await waitFor(() => expect(saveAttitudeCheckIn).toHaveBeenLastCalledWith('token', TODAY, { score: 4, note: 'Slow start' }));
  });

  it('archives a habit only after a confirm, with Undo (FR-52-15)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, habits: [
      { id: 5, name: 'Walk', checkedOnDate: true, currentStreak: 2, archived: false, lastSevenDays: [false, false, false, false, false, true, true] },
    ] });
    vi.mocked(archiveHabit).mockResolvedValue(undefined);
    vi.mocked(restoreHabit).mockResolvedValue(undefined);
    renderPage();

    expect(await screen.findByRole('img', { name: /Last 7 days: .*kept/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More actions for Walk' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(archiveHabit).not.toHaveBeenCalled();
    expect(screen.getByText('Its history is kept.')).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(archiveHabit).toHaveBeenCalledWith('token', 5));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(restoreHabit).toHaveBeenCalledWith('token', 5));
  });

  it('joins follow-ups and Streamline reminders in Also today, each with Done (FR-52-13)', async () => {
    const base = { sourceType: 'MESSAGE' as const, sourceId: 8, sourceLabel: 'Ask Dr Lim', sourceArchived: false, kind: 'TASK' as const,
      status: 'NOT_STARTED' as const, recordArchived: false, createdAt: '2026-12-01T00:00:00Z' };
    vi.mocked(listFollowUps).mockResolvedValue([
      { ...base, id: 1, recordId: 12, title: 'Follow up with Dr Lim', date: TODAY, open: true },
      { ...base, id: 2, recordId: 13, title: 'Already done', date: TODAY, open: false },
      { ...base, id: 3, recordId: 14, title: 'Far away', date: '2099-01-01', open: true },
    ]);
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, streamlineReminders: [
      { kind: 'TASK', id: 21, code: 'T-021', title: 'Send the weekly report', cadence: 'WEEKLY' },
    ] });
    vi.mocked(updateTaskStatus).mockResolvedValue({} as TaskItem);
    renderPage();

    const block = await screen.findByTestId('also-today');
    await waitFor(() => expect(block).toHaveTextContent('Follow up with Dr Lim'));
    expect(block).toHaveTextContent('From message: Ask Dr Lim');
    expect(block).toHaveTextContent('Send the weekly report');
    expect(block).not.toHaveTextContent('Already done');
    expect(block).not.toHaveTextContent('Far away');
    await userEvent.click(within(block).getByRole('button', { name: 'Mark Send the weekly report done' }));
    await waitFor(() => expect(updateTaskStatus).toHaveBeenCalledWith('token', 21, 'COMPLETED'));
  });

  it('closes the day with answers drafted from the day, then shows tomorrow (FR-52-18, FR-52-19)', async () => {
    vi.mocked(createReview).mockResolvedValue({ id: 77, reviewType: 'DAILY', reviewDate: `${TODAY}T18:00:00`, archived: false });
    renderPage();

    const block = await screen.findByTestId('close-the-day');
    await userEvent.click(within(block).getByRole('button', { name: 'Close the day' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: 'What did I complete today?' })).toHaveValue('- Open an account (T-009)');
    expect(within(dialog).getByRole('textbox', { name: 'What is delayed?' })).toHaveValue('- Compare loans (S-003)');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save and close the day' }));

    await waitFor(() => expect(createReview).toHaveBeenCalledWith('token', expect.objectContaining({ reviewType: 'DAILY', completedTasks: '- Open an account (T-009)' }), expect.any(String)));
    expect(await screen.findByText('Day closed.')).toBeInTheDocument();
    await waitFor(() => expect(getDailyPlan).toHaveBeenCalledWith('token', addDaysIso(TODAY, 1)));
  });

  it('moves to the new date when the page comes back after midnight (FR-52-17)', async () => {
    renderPage();
    await screen.findByTestId('day-summary');

    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(`${addDaysIso(TODAY, 1)}T00:10:00`));
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
    });
    vi.useRealTimers();

    expect(await screen.findByText('It is a new day.')).toBeInTheDocument();
    await waitFor(() => expect(getDailyPlan).toHaveBeenLastCalledWith('token', addDaysIso(TODAY, 1)));
  });

  it('says how many done items there are and asks for the rest (V130)', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue({ ...plan, doneTodayMore: 3 });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: `Done today (${(plan.doneToday?.length ?? 0) + 3})` }));
    await userEvent.click(screen.getByRole('button', { name: 'Show all' }));

    await waitFor(() => expect(getDailyPlan).toHaveBeenLastCalledWith('token', TODAY, true));
  });
});
