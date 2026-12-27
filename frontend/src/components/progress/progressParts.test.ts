import { describe, expect, it } from 'vitest';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { exactPercent, explainProgress } from './progressParts';

/** V115 (FR-115-26 to FR-115-30): the numbers of the window against the percentage shown. */
describe('explainProgress', () => {
  const goals = [
    aGoal({ id: 2, dreamId: 1, title: 'Second', progressPercent: 0, sortOrder: 1 }),
    aGoal({ id: 1, dreamId: 1, title: 'First', progressPercent: 100, progressCustom: true, sortOrder: 0 }),
    aGoal({ id: 3, dreamId: 1, title: 'Hidden one', progressPercent: 0, sortOrder: 2, hidden: true }),
    aGoal({ id: 4, dreamId: 1, title: 'Archived one', progressPercent: 100, archived: true }),
    aGoal({ id: 5, dreamId: 9, title: 'Of another dream', progressPercent: 100 }),
  ];
  const steps = [aStep({ id: 10, goalId: 1, progressPercent: 45 }), aStep({ id: 11, goalId: 2, archived: true, progressPercent: 80 })];
  const plan = { goals, steps, tasks: [aTask({ id: 20, stepId: 10, progressPercent: 45 })] };

  it('counts every child the same, hidden ones too, and archived ones not', () => {
    const explained = explainProgress('dream', aDream({ id: 1, progressPercent: 12 }), plan)!;
    expect(explained.parts.map((part) => part.title)).toEqual(['First', 'Second', 'Hidden one']);
    expect(explained).toMatchObject({ value: 33.33, workedOut: 33.33, typed: false });
    expect(explained.parts.map(({ typed, empty, hidden }) => [typed, empty, hidden]))
      .toEqual([[true, false, false], [false, true, false], [false, true, true]]);
    expect(exactPercent(explained.workedOut)).toBe('33.33');
  });

  it('shows a typed value beside the worked-out one', () => {
    expect(explainProgress('goal', goals[1], plan)).toMatchObject({ value: 100, workedOut: 45, typed: true });
    expect(explainProgress('step', steps[0], plan)!.parts[0]).toMatchObject({ kind: 'task', id: 20, empty: false });
  });

  it('has nothing to explain where nothing counts', () => {
    expect(explainProgress('goal', goals[0], plan)).toBeNull();
  });
});
