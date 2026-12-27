import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import type { Dream, Goal, TaskItem, VisionStep, WeekPlan } from '../../types/vision';
import { addDays, mondayOf } from '../../utils/growthContent';
import { localDateIso } from '../../utils/localDate';
import { weekCandidates } from './AddToWeekDialog';
import { WeekPlanView, weekHoursLine } from './WeekPlanView';

vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');

const TODAY = localDateIso();
const MONDAY = mondayOf(TODAY);
const LAST = addDays(MONDAY, -7);
const NEXT = addDays(MONDAY, 7);
const place = { goalId: 2, goalTitle: 'Fund the shop', dreamId: 1, dreamTitle: 'Open a shop' };

const plan = (overrides: Partial<WeekPlan> = {}): WeekPlan => ({
  weekStart: MONDAY, weekEnd: addDays(MONDAY, 6), thisWeek: MONDAY,
  tasksDone: { planned: 2, done: 0, percent: 0 },
  hours: { planned: 9, unestimated: 2, perWeek: 6 },
  tasks: [
    { ...place, id: 1, code: 'T-001', title: 'Call the bank', dueDate: addDays(NEXT, 9), status: 'NOT_STARTED', reason: 'PLANNED', stepId: 3, stepTitle: 'Loan' },
    { ...place, id: 2, code: 'T-002', title: 'Visit the shop', dueDate: TODAY, status: 'NOT_STARTED', reason: 'DUE', stepId: 3, stepTitle: 'Loan' },
  ],
  steps: [{ ...place, id: 5, code: 'S-005', title: 'Choose a name', status: 'NOT_STARTED', taskCount: 0, progressPercent: 0 }],
  lastWeekOpen: [],
  ...overrides,
});

const dream = { id: 1, title: 'Open a shop', archived: false } as Dream;
const other = { id: 9, title: 'Learn to swim', archived: false } as Dream;
const goal = { id: 2, dreamId: 1, title: 'Fund the shop' } as Goal;
const swim = { id: 8, dreamId: 9, title: 'Swim 100 m' } as Goal;
const step = (id: number, title: string, more: Partial<VisionStep> = {}) =>
  ({ id, title, goalId: 2, status: 'NOT_STARTED', archived: false, ...more }) as VisionStep;
const task = (id: number, title: string, more: Partial<TaskItem> = {}) =>
  ({ id, title, stepId: 3, status: 'NOT_STARTED', archived: false, dueDate: addDays(TODAY, 30), ...more }) as TaskItem;

function lists(tasks: TaskItem[], steps: VisionStep[]) {
  vi.mocked(taskApi.listTasks).mockResolvedValue(tasks);
  vi.mocked(stepApi.listSteps).mockResolvedValue(steps);
  vi.mocked(goalApi.listGoals).mockResolvedValue([goal, swim]);
  vi.mocked(dreamApi.listDreams).mockResolvedValue([dream, other]);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  vi.mocked(taskApi.getWeekPlan).mockResolvedValue(plan());
  vi.mocked(taskApi.planTasksWeek).mockResolvedValue(undefined);
});

describe("Planning on This week's plan (V111, WP3)", () => {
  it('names the hours in one line, and links to the hours a week when there are none (FR-111-21)', async () => {
    expect(weekHoursLine({ planned: 9, unestimated: 0, perWeek: 6 })).toBe('About 9 h planned · you have 6 h a week');
    expect(weekHoursLine({ planned: 6.25, unestimated: 1, perWeek: null })).toBe('About 6.3 h planned · 1 item without an estimate');
    const { unmount } = renderPage(<WeekPlanView token="token" />);
    expect(await screen.findByText(/About 9 h planned · you have 6 h a week · 2 items without an estimate/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Set your hours a week' })).not.toBeInTheDocument();
    unmount();
    vi.mocked(taskApi.getWeekPlan).mockResolvedValue(plan({ hours: { planned: 9, unestimated: 0, perWeek: null } }));
    renderPage(<WeekPlanView token="token" />);
    expect(await screen.findByRole('link', { name: 'Set your hours a week' })).toHaveAttribute('href', '/settings/account#time');
  });

  it('takes a planned task out and gives it back with Undo; work that is only due has no such buttons (FR-111-19)', async () => {
    const onChanged = vi.fn();
    renderPage(<WeekPlanView token="token" onChanged={onChanged} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Take out of this week: Call the bank' }));
    expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', [1], '', []);
    expect(onChanged).toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', [1], MONDAY, []);

    const due = screen.getByText('Visit the shop').closest('li')!;
    expect(due).toHaveTextContent('By due date');
    expect(within(due).queryByRole('button', { name: /week/ })).not.toBeInTheDocument();
  });

  it('moves a planned step to next week, and ticks a step without tasks (FR-111-19, FR-111-20)', async () => {
    vi.mocked(stepApi.getStep).mockResolvedValue(step(5, 'Choose a name'));
    vi.mocked(stepApi.updateStepStatus).mockResolvedValue(step(5, 'Choose a name', { status: 'COMPLETED' }));
    const onCompleted = vi.fn();
    const onOpen = vi.fn();
    renderPage(<WeekPlanView token="token" onCompleted={onCompleted} onOpen={onOpen} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Next week: Choose a name' }));
    expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', [], NEXT, [5]);
    await userEvent.click(screen.getByRole('button', { name: 'Choose a name' }));
    expect(onOpen).toHaveBeenCalledWith('STEP', 5);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark Choose a name done' }));
    await waitFor(() => expect(onCompleted).toHaveBeenCalledWith('STEP', 5));
    expect(stepApi.updateStepStatus).toHaveBeenCalledWith('token', 5, 'COMPLETED');
  });

  it("offers last week's open items, one or all, and Leave them keeps the line away (FR-111-22)", async () => {
    vi.mocked(taskApi.getWeekPlan).mockResolvedValue(plan({ lastWeekOpen: [
      { kind: 'TASK', id: 21, title: 'Write to Sok' }, { kind: 'STEP', id: 22, title: 'Find a place' },
    ] }));
    const { unmount } = renderPage(<WeekPlanView token="token" />);
    const line = await screen.findByTestId('last-week-open');
    expect(line).toHaveTextContent('2 items from last week are not done');
    await userEvent.click(within(line).getByRole('button', { name: 'Plan for this week: Find a place' }));
    expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', [], MONDAY, [22]);
    await userEvent.click(within(line).getByRole('button', { name: 'Plan all for this week' }));
    expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', [21], MONDAY, [22]);
    await userEvent.click(screen.getAllByRole('button', { name: 'Undo' }).at(-1)!);
    expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', [21], LAST, [22]);
    await userEvent.click(within(line).getByRole('button', { name: 'Leave them' }));
    expect(screen.queryByTestId('last-week-open')).not.toBeInTheDocument();
    unmount();
    renderPage(<WeekPlanView token="token" />);
    await screen.findByText('Call the bank');
    expect(screen.queryByTestId('last-week-open')).not.toBeInTheDocument();
  });

  it('shows the reason when a change is refused', async () => {
    vi.mocked(taskApi.planTasksWeek).mockRejectedValue(new Error('Server busy'));
    renderPage(<WeekPlanView token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Take out of this week: Call the bank' }));
    expect(await screen.findByText('Server busy')).toBeInTheDocument();
  });
});

describe('Add to this week (V111, FR-111-18, FR-111-23)', () => {
  it('lists open work in view that is not in the week, the late first, then by due date', () => {
    const rows = weekCandidates({
      dreams: [dream, { ...other, archived: true }], goals: [goal, swim],
      steps: [step(3, 'Loan', { targetDate: addDays(TODAY, 5) }), step(5, 'Choose a name'), step(6, 'No date'), step(7, 'Of an archived dream', { goalId: 8 })],
      tasks: [
        task(1, 'In the week already'), task(30, 'In a month', { plannedWeek: NEXT }), task(31, 'Late', { dueDate: addDays(TODAY, -3) }),
        task(32, 'Done', { status: 'COMPLETED' }), task(33, 'Hidden', { hidden: true }), task(34, 'Archived', { archived: true }),
      ],
    }, plan());
    expect(rows.map((row) => row.title)).toEqual(['Late', 'Loan', 'In a month', 'No date']);
    expect(rows[2]).toMatchObject({ kind: 'TASK', from: NEXT, dreamTitle: 'Open a shop' });
  });

  it('searches, chooses by dream, adds several at once, and Undo gives each its own week back', async () => {
    lists([task(30, 'Order the sign', { plannedWeek: NEXT }), task(31, 'Paint the wall'), task(40, 'Buy goggles', { stepId: 7 })],
      [step(3, 'Loan'), step(7, 'First lesson', { goalId: 8 })]);
    renderPage(<WeekPlanView token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add to this week' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add to this week' });
    expect(await within(dialog).findByText('5 open items')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Add' })).toBeDisabled();

    await userEvent.type(within(dialog).getByRole('searchbox', { name: 'Search' }), 'wall');
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Paint the wall/ }));
    await userEvent.clear(within(dialog).getByRole('searchbox', { name: 'Search' }));
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /Order the sign/ }));
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Dream' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Learn to swim' }));
    expect(within(dialog).queryByRole('checkbox', { name: /Order the sign/ })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('checkbox', { name: /First lesson/ }));

    await userEvent.click(within(dialog).getByRole('button', { name: 'Add 3' }));
    expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', expect.arrayContaining([30, 31]), MONDAY, [7]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('3 items planned for this week.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(taskApi.planTasksWeek).toHaveBeenCalledWith('token', [30], NEXT, []);
    expect(taskApi.planTasksWeek).toHaveBeenCalledWith('token', [31], '', [7]);
  });

  it('plans a coming week the same way, never a past one, and keeps the dialog open on an error', async () => {
    lists([task(31, 'Paint the wall')], []);
    vi.mocked(stepApi.listSteps).mockResolvedValue([step(3, 'Loan')]);
    vi.mocked(taskApi.getWeekPlan).mockImplementation((_token, week) => Promise.resolve(plan({ weekStart: week ?? MONDAY, tasks: [], steps: [] })));
    renderPage(<WeekPlanView token="token" />);
    expect(await screen.findByText(/Nothing is planned for this week yet/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next week' }));
    await userEvent.click(await screen.findByRole('button', { name: `Add to the week of ${NEXT}` }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(await within(dialog).findByRole('checkbox', { name: /Paint the wall/ }));
    vi.mocked(taskApi.planTasksWeek).mockRejectedValueOnce(new Error('Server busy'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add 1' }));
    await expectErrorInDialog('Server busy');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add 1' }));
    expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', [31], NEXT, []);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'This week' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Previous week' }));
    await screen.findByText(`Week of ${LAST}`);
    expect(screen.queryByRole('button', { name: /^Add to/ })).not.toBeInTheDocument();
  });

  it('says so when everything is in the week, and when the lists cannot be read', async () => {
    lists([], []);
    vi.mocked(taskApi.listTasks).mockRejectedValueOnce(new Error('Offline'));
    renderPage(<WeekPlanView token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add to this week' }));
    expect(await screen.findByText('Offline')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /again|Retry/i }));
    expect(await screen.findByText('Every open task and step is in this week already.')).toBeInTheDocument();
  });
});
