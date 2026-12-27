import { beforeEach, describe, expect, it } from 'vitest';
import type { Dream, Goal, TaskItem, VisionStep } from '../types/vision';
import { showPausedLine } from '../components/today/pausedLine';
import { hiddenForNow, notNow } from './notNow';
import { undatedPlan } from './undatedItems';

const TODAY = '2026-03-01';
const dream = (more: Partial<Dream> = {}) => ({ id: 1, code: 'D', title: 'Dream', status: 'ACTIVE', archived: false, ...more }) as Dream;
const goal = (id: number, more: Partial<Goal> = {}) => ({ id, code: `G${id}`, dreamId: 1, title: `Goal ${id}`, status: 'IN_PROGRESS', archived: false, ...more }) as Goal;
const step = (id: number, more: Partial<VisionStep> = {}) => ({
  id, code: `S${id}`, goalId: 2, title: `Step ${id}`, sequenceNumber: id, status: 'NOT_STARTED', archived: false, ...more,
}) as VisionStep;
const task = (stepId: number, dueDate: string) => ({ id: stepId * 10, stepId, dueDate, archived: false }) as TaskItem;

const suggestions = (plan: Parameters<typeof undatedPlan>[0], hidden = new Set<string>()) => Object.fromEntries(
  undatedPlan(plan, TODAY, hidden).flatMap((row) => [...row.items, ...row.goals.flatMap((under) => under.items)])
    .map((item) => [item.key, item.suggestion && [item.suggestion.reason.kind, item.suggestion.date]]),
);

describe('suggested dates (V112, FR-112-23)', () => {
  it('takes the last work under an item first', () => {
    const plan = { dreams: [dream()], goals: [goal(2)], steps: [step(3)], tasks: [task(3, '2026-04-10')] };
    expect(suggestions(plan)).toEqual({
      'DREAM-1': ['last-under', '2026-04-10'], 'GOAL-2': ['last-under', '2026-04-10'], 'STEP-3': ['last-under', '2026-04-10'],
    });
  });

  it('then the middle between its neighbours, then the end of its parent', () => {
    const plan = {
      dreams: [dream({ targetDate: '2026-12-31' })], goals: [goal(2, { targetDate: '2026-03-31' })],
      steps: [step(3, { targetDate: '2026-03-11' }), step(4), step(5, { targetDate: '2026-03-21' }), step(6)], tasks: [],
    };
    expect(suggestions(plan)).toEqual({ 'STEP-4': ['between', '2026-03-16'], 'STEP-6': ['between', '2026-03-26'] });
    expect(suggestions({ ...plan, steps: [step(4)] })).toEqual({ 'STEP-4': ['parent-end', '2026-03-31'] });
  });

  it('suggests nothing when nothing is known, and never a day in the past', () => {
    const past = { dreams: [dream({ targetDate: '2026-01-31' })], goals: [goal(2)], steps: [step(3)], tasks: [task(3, '2026-01-05')] };
    expect(suggestions(past)).toEqual({ 'GOAL-2': undefined, 'STEP-3': undefined });
  });

  it('leaves out finished, paused, archived and put-off records', () => {
    const plan = {
      dreams: [dream({ targetDate: '2026-12-31' }), dream({ id: 8, status: 'PAUSED' })],
      goals: [goal(2, { targetDate: '2026-03-31' })],
      steps: [step(3, { status: 'COMPLETED' }), step(4, { archived: true }), step(5)], tasks: [],
    };
    expect(suggestions(plan, new Set(['STEP-5']))).toEqual({});
  });
});

describe('what rests on this device (V112)', () => {
  beforeEach(() => localStorage.clear());

  it('hides an item for 30 days', () => {
    notNow('STEP-5', TODAY);
    expect(hiddenForNow('2026-03-30').has('STEP-5')).toBe(true);
    expect(hiddenForNow('2026-03-31').has('STEP-5')).toBe(false);
    localStorage.setItem('vm.undated.later', 'not json');
    expect(hiddenForNow(TODAY).size).toBe(0);
  });

  it('shows the paused line one day a week', () => {
    expect(showPausedLine(TODAY)).toBe(true);
    expect(showPausedLine(TODAY)).toBe(true);
    expect(showPausedLine('2026-03-04')).toBe(false);
    expect(showPausedLine('2026-03-08')).toBe(true);
  });
});
