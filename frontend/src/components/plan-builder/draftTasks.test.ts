import { describe, expect, it } from 'vitest';
import type { DraftGoal, DraftTask, PlanDraftContent, TaskItem, VisionStep } from '../../types/vision';
import {
  MAX_STEP_TASKS, addTasks, allGaps, countNew, emptyGoal, emptyStep, emptyTask, hoursDiffer, isAfterStep, markEdited, mayBeTwo, mergeWithNext,
  openOldDraft, ownersUsed, restoreTask, setNeedsTasks, splitTask, stepRows, taskFromSuggestion, taskHours, tasksFromLines, twoActions,
} from './draftModel';
import { localProblems, planProblems } from './problems';

const task = (patch: Partial<DraftTask> = {}): DraftTask => ({ ...emptyTask(), key: 't1', title: 'Call the bank', ...patch });
const goalWith = (steps: object[], patch: Partial<DraftGoal> = {}): DraftGoal => ({ ...emptyGoal(), key: 'g1', title: 'Save', ...patch,
  steps: steps.map((step, index) => ({ ...emptyStep(), key: `s${index + 1}`, title: `Step ${index + 1}`, ...step })) });
const draft = (...tasks: DraftTask[]): PlanDraftContent => ({ goals: [goalWith([{ complex: true, targetDate: '2027-05-01', tasks }])] });
const tasksOf = (content: PlanDraftContent) => content.goals[0].steps[0].tasks;
const path = { goalKey: 'g1', stepKey: 's1', taskKey: 't1' };
const saved = (patch: Partial<VisionStep>) => ({ id: 31, goalId: 3, title: 'Visit banks', owner: 'Me', complex: false, archived: false,
  sequenceNumber: 1, priority: 'HIGH', ...patch }) as VisionStep;

describe('V76 tasks in the draft', () => {
  it('lists steps that need tasks first, then the ones with tasks, then simple ones (FR-76-16)', () => {
    const goal = goalWith([{}, { complex: true, tasks: [task()] }, { complex: true }], { existingId: 3 });
    const planTasks = [{ id: 9, stepId: 31, sortOrder: 2 }, { id: 8, stepId: 31, sortOrder: 5 }, { id: 7, stepId: 31, archived: true }] as TaskItem[];
    const rows = stepRows(goal, [saved({ complex: true }), saved({ id: 32, archived: true }), saved({ id: 33, goalId: 4 })], planTasks);
    expect(rows.map((row) => [row.id, row.complex, row.count])).toEqual([['s3', true, 0], ['e31', true, 2], ['s2', true, 1], ['s1', false, 0]]);
    expect(rows[1].savedTasks.map((item) => item.id)).toEqual([9, 8]);
  });

  it('records the change to a saved step without editing it (FR-76-17, D-76-5)', () => {
    const start: PlanDraftContent = { goals: [goalWith([], { existingId: 3 })] };
    const on = setNeedsTasks(start, 'g1', { existing: saved({}) }, true);
    expect(on.goals[0].steps[0]).toMatchObject({ existingId: 31, complex: false, makeComplex: true, edited: false });
    expect(stepRows(on.goals[0], [saved({})], [])[0].complex).toBe(true);
    expect(setNeedsTasks(on, 'g1', { existing: saved({}) }, false).goals[0].steps[0].makeComplex).toBe(false);
    const fresh = setNeedsTasks({ goals: [goalWith([{ requestId: 4 }])] }, 'g1', { key: 's1' }, true).goals[0].steps[0];
    expect(fresh).toMatchObject({ complex: true, edited: false });
  });

  it('adds one task per line, at most 20 and as many as fit (FR-76-19)', () => {
    expect(tasksFromLines(' Call \r\n\n Write\n').tasks.map((item) => [item.title, item.owner, item.priority])).toEqual([
      ['Call', 'Me', 'MEDIUM'], ['Write', 'Me', 'MEDIUM']]);
    const many = Array.from({ length: 25 }, (_, index) => `Task ${index}`).join('\n');
    expect(tasksFromLines(many)).toMatchObject({ left: 5 });
    expect(tasksFromLines(many, 3).tasks).toHaveLength(3);
    expect(tasksFromLines(many, -1).tasks).toHaveLength(0);
    expect(MAX_STEP_TASKS).toBe(40);
  });

  it('compares hours and dates with the step (FR-76-22, FR-76-23)', () => {
    const row = { draft: { ...emptyStep(), tasks: [task({ estimatedHours: 0.25 }), task({ estimatedHours: 2 })] },
      savedTasks: [{ id: 1, estimatedHours: 1 }] as TaskItem[] };
    expect(taskHours(row)).toBe(3.25);
    expect([hoursDiffer(5, 4), hoursDiffer(5.5, 4), hoursDiffer(2, 4), hoursDiffer(0, 4), hoursDiffer(3, null)]).toEqual([false, true, true, false, false]);
    expect(isAfterStep(task({ dueDate: '2027-05-02' }), '2027-05-01')).toBe(true);
    expect(isAfterStep(task({ dueDate: '2027-05-01' }), '2027-05-01')).toBe(false);
    expect(isAfterStep(task(), '2027-05-01')).toBe(false);
  });

  it('sees two actions joined by "and" in English and Khmer, or more than half a day (FR-76-24)', () => {
    expect(twoActions('Call the bank and book a visit')).toEqual(['Call the bank', 'Book a visit']);
    expect(twoActions('Buy bread and milk')).toBeNull();
    expect(twoActions('ហៅធនាគារ និងកក់ការណាត់')).toEqual(['ហៅធនាគារ', 'កក់ការណាត់']);
    expect(twoActions('ទិញនំប៉័ងនិងទឹកដោះគោ')).toBeNull();
    expect(mayBeTwo(task({ estimatedHours: 5 }))).toBe(true);
    expect(mayBeTwo(task({ estimatedHours: 5, oneTask: true }))).toBe(false);
    expect(mayBeTwo(task({ estimatedHours: 4 }))).toBe(false);
  });

  it('splits by the two actions and shares the hours; other titles get an empty second task', () => {
    const [first, second] = tasksOf(splitTask(draft(task({ title: 'Call the bank and book a visit', estimatedHours: 5, owner: 'Dara' })), path));
    expect(first).toMatchObject({ key: 't1', title: 'Call the bank', estimatedHours: 2.5 });
    expect(second).toMatchObject({ title: 'Book a visit', estimatedHours: 2.5, owner: 'Dara' });
    expect(tasksOf(splitTask(draft(task()), path)).map((item) => item.title)).toEqual(['Call the bank', '']);
    const full = draft(task(), ...Array.from({ length: 39 }, (_, index) => task({ key: `x${index}` })));
    expect(splitTask(full, path)).toBe(full);
  });

  it('puts a removed task back in its place, once', () => {
    const removed = task({ key: 't2', title: 'Second' });
    const back = restoreTask(draft(task(), task({ key: 't3' })), 'g1', 's1', removed, 1);
    expect(tasksOf(back).map((item) => item.key)).toEqual(['t1', 't2', 't3']);
    expect(tasksOf(restoreTask(back, 'g1', 's1', removed, 0))).toHaveLength(3);
  });

  it('keeps the AI reason and asks who does a task the AI gave to a person (FR-76-21, FR-76-26)', () => {
    expect(taskFromSuggestion({ title: 'Ask', priority: 'LOW', owner: null, reason: 'It comes first' }, 4))
      .toMatchObject({ owner: '', confirmOwner: true, reason: 'It comes first' });
    expect(taskFromSuggestion({ title: 'Ask', priority: 'LOW', owner: 'Me' })).toMatchObject({ confirmOwner: false });
    const suggested = task({ requestId: 4, edited: false });
    expect(markEdited({ ...suggested, edited: false }, { gap: null }).edited).toBe(false);
    expect(markEdited({ ...suggested, edited: false }, { owner: 'Dara' }).edited).toBe(true);
    expect(ownersUsed({ goals: [goalWith([{ owner: 'Dara', tasks: [task({ owner: 'dara ' }), task({ owner: 'Me' }), task({ owner: 'Sokha' })] }])] }))
      .toEqual(['Dara', 'Sokha']);
  });

  it('opens an old Blocked task as a gap and keeps every other status (FR-76-20)', () => {
    const long = 'x'.repeat(250);
    const opened = openOldDraft(draft(task({ status: 'BLOCKED', blockerReason: long }), task({ key: 't2', status: 'IN_PROGRESS' }),
      task({ key: 't3', status: 'BLOCKED' })));
    expect(tasksOf(opened)[0]).toMatchObject({ status: 'NOT_STARTED', blockerReason: null, gap: { kind: 'OTHER', description: long } });
    expect(tasksOf(opened)[1].status).toBe('IN_PROGRESS');
    expect(openOldDraft(opened)).toBe(opened);
    expect(allGaps(opened).map((item) => item.task?.key)).toEqual(['t1', 't3']);
    expect(countNew(opened)).toMatchObject({ tasks: 3, gaps: 2 });
    // One without a reason asks for it, with its place.
    expect(localProblems(opened).find((problem) => problem.target.field === 'gap')).toMatchObject({ stage: 'TASKS', target: { itemKey: 't3' } });
    expect(tasksOf(mergeWithNext(opened, path))[0].gap?.note).toHaveLength(200);
  });

  it('makes a task after its step a Must at once, and leaves a saved step to the server (FR-76-22)', () => {
    const late = addTasks(draft(), 'g1', 's1', [task({ dueDate: '2027-06-01' })]);
    const issue = { kind: 'TASK_AFTER_STEP', itemType: 'TASK' as const, itemKey: 't1', parentKey: 's1', problem: 'Late', fromAi: false,
      rule: 'R-04' as const, level: 'MUST' as const };
    const found = planProblems(late, [issue]).filter((problem) => problem.target.field === 'conflict');
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ level: 'error', stage: 'WHEN', issue });
    const onSaved = { goals: late.goals.map((goal) => ({ ...goal, steps: goal.steps.map((step) => ({ ...step, existingId: 5 })) })) };
    expect(planProblems(onSaved, []).some((problem) => problem.target.field === 'conflict')).toBe(false);
    expect(planProblems(onSaved, [issue])).toHaveLength(1);
  });
});
