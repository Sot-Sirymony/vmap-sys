import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aDream, aGoal } from '../test/builders';
import { areaSummary } from './areaSummary';

describe('areaSummary (V95, FR-95-11 to FR-95-13)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-24T09:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('has no entry for an area without dreams', () => {
    expect(areaSummary([], []).size).toBe(0);
    expect(areaSummary([], [aGoal({ dreamId: 5 })]).size).toBe(0);
  });

  it('counts the live dreams and goals of each area', () => {
    const summary = areaSummary(
      [aDream({ id: 1, visionAreaId: 1 }), aDream({ id: 2, visionAreaId: 1 }), aDream({ id: 3, visionAreaId: 2 })],
      [aGoal({ id: 1, dreamId: 1 }), aGoal({ id: 2, dreamId: 2 }), aGoal({ id: 3, dreamId: 2 })],
    );
    expect(summary.get(1)).toMatchObject({ dreams: 2, goals: 3 });
    expect(summary.get(2)).toMatchObject({ dreams: 1, goals: 0, progress: null });
  });

  it('leaves out archived dreams and goals', () => {
    const summary = areaSummary(
      [aDream({ id: 1 }), aDream({ id: 2, archived: true, targetDate: '2020-01-01' })],
      [aGoal({ id: 1, dreamId: 1, progressPercent: 40 }), aGoal({ id: 2, dreamId: 1, progressPercent: 100, archived: true }), aGoal({ id: 3, dreamId: 2 })],
    );
    expect(summary.get(1)).toEqual({ dreams: 1, goals: 1, progress: 40, nextTarget: '2028-06-30', overdueDreams: 0 });
  });

  it('takes the area from the dream, as the Dashboard does, not from the goal’s own life area (V66)', () => {
    const summary = areaSummary([aDream({ id: 1, visionAreaId: 1 }), aDream({ id: 2, visionAreaId: 2 })], [aGoal({ dreamId: 1, visionAreaId: 2 })]);
    expect(summary.get(1)?.goals).toBe(1);
    expect(summary.get(2)?.goals).toBe(0);
  });

  it('takes the earliest date of the open dreams; completed dreams are never overdue (BR-95-4)', () => {
    const summary = areaSummary([
      aDream({ id: 1, targetDate: '2027-05-01' }),
      aDream({ id: 2, targetDate: '2026-12-19', status: 'PAUSED' }),
      aDream({ id: 3, targetDate: '2026-01-01', status: 'COMPLETED' }),
      aDream({ id: 4, targetDate: undefined }),
    ], []);
    expect(summary.get(1)).toMatchObject({ dreams: 4, nextTarget: '2026-12-19', overdueDreams: 1 });
  });

  it('does not count a date of today as overdue', () => {
    expect(areaSummary([aDream({ targetDate: '2026-12-24' })], []).get(1)).toMatchObject({ nextTarget: '2026-12-24', overdueDreams: 0 });
    expect(areaSummary([aDream({ targetDate: '2026-12-23' })], []).get(1)).toMatchObject({ overdueDreams: 1 });
  });

  // DashboardService.averageGoalProgress: BigDecimal sum / count, scale 0, HALF_UP.
  it.each([
    [[50, 51], 51],
    [[33.33, 33.33, 33.34], 33],
    [[12.25, 12.75], 13],
    [[12.24, 12.75], 12],
    [[0, 0, 1], 0],
    [[0.1, 0.2, 1.2], 1],
    [[100, 100], 100],
    [[10, 20, 100, 50], 45],
  ])('rounds the average of %j to %i, like the Dashboard (BR-95-1)', (progress, expected) => {
    const goals = progress.map((progressPercent, index) => aGoal({ id: index + 1, progressPercent }));
    expect(areaSummary([aDream()], goals).get(1)?.progress).toBe(expected);
  });

  it('works out a very large plan in one quick pass (NFR-95-03)', () => {
    const dreams = Array.from({ length: 500 }, (_, index) => aDream({ id: index + 1, visionAreaId: (index % 50) + 1 }));
    const goals = Array.from({ length: 3000 }, (_, index) => aGoal({ id: index + 1, dreamId: (index % 500) + 1, progressPercent: 50 }));
    const start = performance.now();
    const summary = areaSummary(dreams, goals);
    expect(performance.now() - start).toBeLessThan(100);
    expect(summary.size).toBe(50);
    expect(summary.get(1)).toMatchObject({ dreams: 10, goals: 60, progress: 50 });
  });
});
