import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DailyPlanItem, Goal, TaskItem, VisionStep } from '../../types/vision';
import { catchUpItems, EMPTY_GROUPS, offerCatchUp } from './todayModel';
import { firstOpenTask, putTaskOnToday, todayLink } from './firstTask';

vi.mock('../../api/dailyPlanApi', () => ({ getDailyPlan: vi.fn(), saveDailyFocus: vi.fn() }));
import { getDailyPlan, saveDailyFocus } from '../../api/dailyPlanApi';

const TODAY = '2026-12-19';
const item = (more: Partial<DailyPlanItem>): DailyPlanItem => ({
  kind: 'TASK', id: 1, code: 'T-001', title: 'A', owner: 'Me', priority: 'MEDIUM', dueDate: TODAY, status: 'NOT_STARTED',
  overdue: false, dreamId: 1, dreamTitle: 'Dream', ...more,
});

describe('Catch up (V71, FR-71-10, Q-71-02)', () => {
  it('offers at 5 late items, or 1 late item after 3 days away', () => {
    expect(offerCatchUp(4, 0)).toBe(false);
    expect(offerCatchUp(5, 0)).toBe(true);
    expect(offerCatchUp(1, 3)).toBe(true);
    expect(offerCatchUp(1, 2)).toBe(false);
    expect(offerCatchUp(0, 10)).toBe(false);
    expect(offerCatchUp(2, null)).toBe(false);
  });

  it('sorts late items and late Focus items, oldest first', () => {
    const items = catchUpItems({
      ...EMPTY_GROUPS,
      late: [item({ id: 1, title: 'Newer', dueDate: '2026-12-17' })],
      focus: [item({ id: 2, title: 'Oldest', dueDate: '2026-12-01' }), item({ id: 3, title: 'On time' })],
    }, TODAY);
    expect(items.map((row) => row.title)).toEqual(['Oldest', 'Newer']);
  });
});

const goal = (id: number, sortOrder: number, dreamId = 1) => ({ id, dreamId, sortOrder, archived: false }) as unknown as Goal;
const step = (id: number, goalId: number, sequenceNumber: number) => ({ id, goalId, sequenceNumber, archived: false }) as unknown as VisionStep;
const task = (id: number, stepId: number, more: Partial<TaskItem> = {}) =>
  ({ id, stepId, title: `T${id}`, status: 'NOT_STARTED', dueDate: '2026-12-20', sortOrder: id, archived: false, ...more }) as TaskItem;

describe('first open task (V71, FR-71-06, FR-71-08)', () => {
  const goals = [goal(1, 2), goal(2, 1), goal(9, 1, 2)];
  const steps = [step(10, 1, 1), step(20, 2, 1), step(90, 9, 1)];

  it('takes the earliest due date first', () => {
    const tasks = [task(1, 20), task(2, 10, { dueDate: '2026-12-19' })];
    expect(firstOpenTask(1, goals, steps, tasks)?.id).toBe(2);
  });

  it('on the same date, follows the plan order', () => {
    expect(firstOpenTask(1, goals, steps, [task(1, 10), task(2, 20)])?.id).toBe(2);
  });

  it('skips done, paused, archived and other dreams’ tasks', () => {
    const tasks = [
      task(1, 10, { status: 'COMPLETED' }), task(2, 10, { status: 'PAUSED' }),
      task(3, 10, { archived: true }), task(4, 90, { dueDate: '2026-12-01' }),
    ];
    expect(firstOpenTask(1, goals, steps, tasks)).toBeNull();
  });

  it('puts an undated task last', () => {
    expect(firstOpenTask(1, goals, steps, [task(1, 20, { dueDate: undefined }), task(2, 10)])?.id).toBe(2);
  });
});

describe('put a task on Today (V71, FR-71-07)', () => {
  beforeEach(() => vi.clearAllMocks());
  const plan = (focus: DailyPlanItem[]) => ({ groups: { focus } }) as never;

  it('adds the task when Focus has room', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(plan([item({ id: 7 })]));
    expect(await putTaskOnToday('tok', { id: 3 }, TODAY)).toBe('added');
    const saved = vi.mocked(saveDailyFocus).mock.calls[0];
    expect(saved[1]).toBe(TODAY);
    expect(saved[2].map(({ kind, id }) => ({ kind, id }))).toEqual([{ kind: 'TASK', id: 7 }, { kind: 'TASK', id: 3 }]);
  });

  it('leaves a full Focus alone', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(plan([item({ id: 1 }), item({ id: 2 }), item({ id: 4 })]));
    expect(await putTaskOnToday('tok', { id: 3 }, TODAY)).toBe('full');
    expect(saveDailyFocus).not.toHaveBeenCalled();
  });

  it('does nothing when the task is already there', async () => {
    vi.mocked(getDailyPlan).mockResolvedValue(plan([item({ id: 3 })]));
    expect(await putTaskOnToday('tok', { id: 3 }, TODAY)).toBe('already');
    expect(saveDailyFocus).not.toHaveBeenCalled();
  });

  it('links to the highlighted row, or to the replace choice', () => {
    expect(todayLink(3, 'added')).toBe('/today?highlight=TASK-3');
    expect(todayLink(3, 'full')).toBe('/today?focusAdd=3');
  });
});
