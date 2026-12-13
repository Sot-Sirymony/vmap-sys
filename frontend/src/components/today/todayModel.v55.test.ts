import { describe, expect, it } from 'vitest';
import type { DailyPlanItem } from '../../types/vision';
import { byLatenessThenPriority, dayCounts, EMPTY_GROUPS, groupFor, loadOf, whyLine } from './todayModel';

const TODAY = '2026-12-14';
const item = (more: Partial<DailyPlanItem>): DailyPlanItem => ({
  kind: 'TASK', id: 1, code: 'T-001', title: 'A', owner: 'Me', priority: 'MEDIUM', dueDate: TODAY, status: 'NOT_STARTED',
  overdue: false, dreamId: 1, dreamTitle: 'Dream', ...more,
});

describe('todayModel (V55)', () => {
  it('places an item in the first group that fits (FR-55-03)', () => {
    expect(groupFor(item({ status: 'BLOCKED', dueDate: '2026-12-01' }), TODAY)).toBe('stuck');
    expect(groupFor(item({ status: 'WAITING' }), TODAY)).toBe('waiting');
    expect(groupFor(item({ status: 'IN_PROGRESS', dueDate: '2026-12-10' }), TODAY)).toBe('late');
    expect(groupFor(item({ status: 'IN_PROGRESS' }), TODAY)).toBe('dueToday');
    expect(groupFor(item({ status: 'IN_PROGRESS', dueDate: '2026-12-18' }), TODAY)).toBe('inProgress');
    expect(groupFor(item({ dueDate: '2026-12-18' }), TODAY)).toBe('comingUp');
  });

  it('counts Focus as to do or late, Stuck and Waiting apart (BR-55-05)', () => {
    const counts = dayCounts({
      ...EMPTY_GROUPS,
      focus: [item({ id: 1 }), item({ id: 2, dueDate: '2026-12-10' })],
      dueToday: [item({ id: 3 })],
      stuck: [item({ id: 4, status: 'BLOCKED' })],
      waiting: [item({ id: 5, status: 'WAITING' }), item({ id: 6, status: 'WAITING' })],
    }, TODAY);
    expect(counts).toEqual({ toDo: 2, late: 1, done: 0, stuck: 1, waiting: 2 });
  });

  it('adds hours of Focus, Late and Due today, and counts those without an estimate (FR-55-08)', () => {
    const load = loadOf({
      ...EMPTY_GROUPS,
      focus: [item({ details: { helpers: 0, helpersAsked: 0, estimatedHours: 1.5 } })],
      late: [item({ details: { helpers: 0, helpersAsked: 0, estimatedHours: 2 } })],
      dueToday: [item({})],
      stuck: [item({ details: { helpers: 0, helpersAsked: 0, estimatedHours: 9 } })],
    });
    expect(load).toEqual({ plannedHours: 3.5, unestimated: 1 });
  });

  it('sorts the oldest first, then by priority (FR-55-06)', () => {
    const rows = [item({ id: 1, title: 'B', priority: 'LOW' }), item({ id: 2, title: 'C', dueDate: '2026-12-01' }), item({ id: 3, title: 'A', priority: 'CRITICAL' })];
    expect(rows.sort(byLatenessThenPriority).map((row) => row.title)).toEqual(['C', 'A', 'B']);
  });

  it('cuts the why line at 120 characters, and shows nothing without a why (FR-55-10)', () => {
    expect(whyLine(item({}))).toBe('');
    const long = whyLine(item({ details: { helpers: 0, helpersAsked: 0, dreamWhy: 'x'.repeat(300) } }));
    expect(long.length).toBeLessThanOrEqual(120);
    expect(long.endsWith('…')).toBe(true);
  });
});
