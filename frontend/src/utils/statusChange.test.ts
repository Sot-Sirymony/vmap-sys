import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import { aGoal, aStep, aTask } from '../test/builders';
import type { TaskItem } from '../types/vision';
import { ChangedElsewhere, changeStatus, undoStatusChange } from './statusChange';

vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');

const goal = aGoal({ id: 1, status: 'IN_PROGRESS' });
const step = aStep({ id: 2, goalId: 1, status: 'IN_PROGRESS' });
const before = aTask({ id: 3, stepId: 2, status: 'IN_PROGRESS', progressPercent: 40 });
const after: TaskItem = { ...before, status: 'COMPLETED', progressPercent: 100 };

/** V100 (FR-100-21, FR-100-22). */
describe('undoStatusChange', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(taskApi.getTask).mockResolvedValue(after);
    vi.mocked(stepApi.getStep).mockResolvedValue(step);
    vi.mocked(goalApi.getGoal).mockResolvedValue(goal);
  });

  it('puts back the status and progress, and keeps the rest as it is on the server', async () => {
    await undoStatusChange('t', { kind: 'TASK', before, after });
    expect(taskApi.updateTask).toHaveBeenCalledWith('t', 3, expect.objectContaining({ title: before.title, status: 'IN_PROGRESS', progressPercent: 40 }));
  });

  it('puts back the reason for being blocked', async () => {
    const blocked = aTask({ id: 3, status: 'BLOCKED', progressPercent: 100, blockerReason: 'No signature' });
    const freed: TaskItem = { ...blocked, status: 'BLOCKED', blockerReason: 'No budget' };
    vi.mocked(taskApi.getTask).mockResolvedValue(freed);
    await undoStatusChange('t', { kind: 'TASK', before: blocked, after: freed });
    expect(taskApi.updateTask).toHaveBeenCalledWith('t', 3, expect.objectContaining({ status: 'BLOCKED', blockerReason: 'No signature' }));
  });

  it('sends only the status when nothing else changed, so an undated older task works too', async () => {
    const started: TaskItem = { ...before, status: 'WAITING' };
    vi.mocked(taskApi.getTask).mockResolvedValue(started);
    await undoStatusChange('t', { kind: 'TASK', before, after: started });
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('t', 3, 'IN_PROGRESS');
    expect(taskApi.updateTask).not.toHaveBeenCalled();
  });

  it.each([
    ['status', { status: 'PAUSED' as const }], ['title', { title: 'Renamed' }], ['progress', { progressPercent: 60 }],
    ['reason', { blockerReason: 'New' }], ['archive', { archived: true }],
  ])('changes nothing when the %s was changed elsewhere', async (_what, change) => {
    vi.mocked(taskApi.getTask).mockResolvedValue({ ...after, ...change });
    await expect(undoStatusChange('t', { kind: 'TASK', before, after, parents: { step, goal } })).rejects.toBeInstanceOf(ChangedElsewhere);
    expect(taskApi.updateTask).not.toHaveBeenCalled();
    expect(taskApi.updateTaskStatus).not.toHaveBeenCalled();
    expect(stepApi.updateStepStatus).not.toHaveBeenCalled();
  });

  it('is not stopped by a new place in the list, a newer time stamp, or null for empty', async () => {
    vi.mocked(taskApi.getTask).mockResolvedValue({ ...after, sortOrder: 9, listOrder: 4, updatedAt: '2030-01-01T00:00:00Z', plannedWeek: null });
    await undoStatusChange('t', { kind: 'TASK', before, after: { ...after, plannedWeek: undefined } });
    expect(taskApi.updateTask).toHaveBeenCalled();
  });

  it('opens a step and goal again that the last task had completed, and leaves others alone', async () => {
    vi.mocked(stepApi.getStep).mockResolvedValue({ ...step, status: 'COMPLETED' });
    vi.mocked(goalApi.getGoal).mockResolvedValue({ ...goal, status: 'COMPLETED' });
    await undoStatusChange('t', { kind: 'TASK', before, after, parents: { step, goal } });
    expect(stepApi.updateStepStatus).toHaveBeenCalledWith('t', 2, 'IN_PROGRESS');
    expect(goalApi.updateGoalStatus).toHaveBeenCalledWith('t', 1, 'IN_PROGRESS');

    vi.clearAllMocks();
    await undoStatusChange('t', { kind: 'TASK', before, after, parents: { step: { ...step, status: 'COMPLETED' }, goal: { ...goal, status: 'COMPLETED' } } });
    expect(stepApi.updateStepStatus).not.toHaveBeenCalled();
    expect(goalApi.updateGoalStatus).not.toHaveBeenCalled();
  });

  it('puts a parent back as Not started when the server has opened it again itself', async () => {
    vi.mocked(stepApi.getStep).mockResolvedValue({ ...step, status: 'IN_PROGRESS' });
    vi.mocked(goalApi.getGoal).mockResolvedValue({ ...goal, status: 'IN_PROGRESS' });
    await undoStatusChange('t', { kind: 'TASK', before, after, parents: { step: { ...step, status: 'NOT_STARTED' }, goal } });
    expect(stepApi.updateStepStatus).toHaveBeenCalledWith('t', 2, 'NOT_STARTED');
    expect(goalApi.updateGoalStatus).not.toHaveBeenCalled();
  });

  it('puts back a step and a goal', async () => {
    const stepDone = { ...step, status: 'COMPLETED' as const };
    vi.mocked(stepApi.getStep).mockResolvedValue(stepDone);
    await undoStatusChange('t', { kind: 'STEP', before: step, after: stepDone, parents: { goal } });
    expect(stepApi.updateStepStatus).toHaveBeenCalledWith('t', 2, 'IN_PROGRESS');

    const goalDone = { ...goal, status: 'COMPLETED' as const };
    vi.mocked(goalApi.getGoal).mockResolvedValue(goalDone);
    await undoStatusChange('t', { kind: 'GOAL', before: goal, after: goalDone });
    expect(goalApi.updateGoalStatus).toHaveBeenCalledWith('t', 1, 'IN_PROGRESS');
  });
});

describe('changeStatus', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(taskApi.getTask).mockResolvedValue(before);
    vi.mocked(taskApi.updateTaskStatus).mockResolvedValue(after);
    vi.mocked(stepApi.getStep).mockResolvedValue(step);
    vi.mocked(goalApi.getGoal).mockResolvedValue(goal);
  });

  it('keeps the task, its step and its goal as they were before it was completed', async () => {
    await expect(changeStatus('t', 'TASK', 3, 'COMPLETED')).resolves.toEqual({ kind: 'TASK', before, after, parents: { step, goal } });
  });

  it('changes the status even when Undo cannot be prepared', async () => {
    vi.mocked(taskApi.getTask).mockRejectedValue(new Error('gone'));
    await expect(changeStatus('t', 'TASK', 3, 'COMPLETED')).resolves.toBeNull();
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('t', 3, 'COMPLETED');
  });

  it('works without the step and goal above, and passes on a refusal', async () => {
    vi.mocked(goalApi.getGoal).mockRejectedValue(new Error('gone'));
    await expect(changeStatus('t', 'TASK', 3, 'COMPLETED')).resolves.toMatchObject({ parents: undefined });
    vi.mocked(stepApi.updateStepStatus).mockRejectedValue(new Error('No tasks yet'));
    await expect(changeStatus('t', 'STEP', 2, 'COMPLETED')).rejects.toThrow('No tasks yet');
  });
});
