import { describe, expect, it } from 'vitest';
import type { DailyPlanItem } from '../../types/vision';
import { EMPTY_GROUPS, pickNextStep, splitDay } from './todayModel';

const item = (more: Partial<DailyPlanItem>): DailyPlanItem => ({
  kind: 'TASK', id: 1, code: 'T-001', title: 'A', owner: 'Me', priority: 'MEDIUM', dueDate: '2026-12-18', status: 'NOT_STARTED',
  overdue: false, dreamId: 1, dreamTitle: 'Dream', ...more,
});

describe('todayModel (V71)', () => {
  it('picks the first item of Focus, then Late, Due today, In progress (D-71-2)', () => {
    const focus = item({ id: 1 });
    const late = item({ id: 2 });
    const due = item({ id: 3 });
    const started = item({ id: 4, status: 'IN_PROGRESS' });
    const groups = { ...EMPTY_GROUPS, focus: [focus], late: [late], dueToday: [due], inProgress: [started] };
    expect(pickNextStep(groups)).toEqual({ item: focus, group: 'focus' });
    expect(pickNextStep({ ...groups, focus: [] })).toEqual({ item: late, group: 'late' });
    expect(pickNextStep({ ...groups, focus: [], late: [] })).toEqual({ item: due, group: 'dueToday' });
    expect(pickNextStep({ ...groups, focus: [], late: [], dueToday: [] })).toEqual({ item: started, group: 'inProgress' });
  });

  it('never picks a stuck or waiting item, nor Coming up (D-71-2)', () => {
    expect(pickNextStep({ ...EMPTY_GROUPS, stuck: [item({ status: 'BLOCKED' })], waiting: [item({ status: 'WAITING' })], comingUp: [item({})] })).toBeNull();
    // A blocked Focus item is skipped.
    const late = item({ id: 2 });
    expect(pickNextStep({ ...EMPTY_GROUPS, focus: [item({ id: 1, status: 'BLOCKED' })], late: [late] })?.item).toBe(late);
  });

  it('splits the day: the next step out of its group, the rest counted as later (FR-71-06)', () => {
    const a = item({ id: 1 });
    const b = item({ id: 2 });
    const c = item({ kind: 'STEP', id: 1, code: 'S-001' });
    const split = splitDay({ ...EMPTY_GROUPS, late: [a, b], dueToday: [c], comingUp: [item({ id: 9 })] });
    expect(split.next?.item).toBe(a);
    expect(split.rest.late).toEqual([b]);
    // A step with the same id is a different item.
    expect(split.rest.dueToday).toEqual([c]);
    expect(split.later).toBe(3);
  });

  it('keeps every group when there is no next step', () => {
    const split = splitDay({ ...EMPTY_GROUPS, comingUp: [item({})] });
    expect(split.next).toBeNull();
    expect(split.later).toBe(1);
  });
});
