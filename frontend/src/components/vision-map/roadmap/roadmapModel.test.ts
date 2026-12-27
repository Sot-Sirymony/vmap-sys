import { describe, expect, it } from 'vitest';
import { aDream, aGoal, aStep, aTask } from '../../../test/builders';
import { buildRoadmap } from './roadmapModel';

const dream = aDream({ id: 1 });
const goal = (id: number, extra = {}) => aGoal({ id, dreamId: 1, status: 'IN_PROGRESS', ...extra });
const step = (id: number, goalId: number, extra = {}) => aStep({ id, goalId, sequenceNumber: id, status: 'NOT_STARTED', ...extra });

describe('buildRoadmap (BRD 128.0.0)', () => {
  it('orders goals by their saved order and steps by their number (FR-128-04, 05)', () => {
    const roadmap = buildRoadmap(dream, [goal(1, { sortOrder: 2 }), goal(2, { sortOrder: 1 }), aGoal({ id: 3, dreamId: 9 })],
      [step(5, 1, { sequenceNumber: 2 }), step(6, 1, { sequenceNumber: 1 })], [], false);
    expect(roadmap.goals.map((node) => node.goal.id)).toEqual([2, 1]);
    expect(roadmap.goals[1].steps.map((node) => node.step.id)).toEqual([6, 5]);
  });

  it('marks the first step that can be done now (FR-128-09)', () => {
    const roadmap = buildRoadmap(dream, [goal(1)], [
      step(1, 1, { status: 'COMPLETED' }),
      step(2, 1, { status: 'BLOCKED' }),
      step(3, 1, { status: 'PAUSED' }),
      step(4, 1, { startsAfterStepId: 2 }),
      step(5, 1, { startsAfterStepId: 1 }),
    ], [], false);
    expect(roadmap.nextStepId).toBe(5);
    expect(roadmap.goals[0].steps[3].after?.id).toBe(2);
  });

  it('skips the steps of a finished or paused goal, and may find none', () => {
    const goals = [goal(1, { status: 'PAUSED' }), goal(2, { status: 'COMPLETED' })];
    expect(buildRoadmap(dream, goals, [step(1, 1), step(2, 2)], [], false).nextStepId).toBeNull();
  });

  it('leaves out what is hidden, with everything under it, and counts it (FR-128-12)', () => {
    const goals = [goal(1), goal(2, { hidden: true })];
    const steps = [step(1, 1, { hidden: true }), step(2, 2), step(3, 1)];
    const tasks = [aTask({ id: 1, stepId: 1 }), aTask({ id: 2, stepId: 2 }), aTask({ id: 3, stepId: 3, hidden: true })];
    const roadmap = buildRoadmap(dream, goals, steps, tasks, false);
    expect(roadmap.goals.map((node) => node.goal.id)).toEqual([1]);
    expect(roadmap.goals[0].steps.map((node) => node.step.id)).toEqual([3]);
    // Goal 2 with its step and task, step 1 with its task, and task 3.
    expect(roadmap.hidden).toBe(6);
    expect(roadmap.nextStepId).toBe(3);
    expect(buildRoadmap(dream, goals, steps, tasks, true).goals).toHaveLength(2);
  });

  it('gives the dream the average of its goals, or its own typed progress', () => {
    const goals = [goal(1, { progressPercent: 20 }), goal(2, { progressPercent: 61 })];
    expect(buildRoadmap(dream, goals, [], [], false).progress).toBe(41);
    expect(buildRoadmap(aDream({ id: 1, progressCustom: true, progressPercent: 90 }), goals, [], [], false).progress).toBe(90);
  });
});
