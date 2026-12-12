import { describe, expect, it } from 'vitest';
import { aDream, aGoal, aStep, aTask } from '../../../test/builders';
import { buildDreamTimeline, toDay, type TimelineRow } from '../../../utils/timeline';
import { endChange } from './DateProblemsPanel';
import { findDateProblems, groupDateProblems } from './dateProblems';
import { baseZoom, monthOf, scaleFor, weekEndDay, zoomStep } from './timelineScale';
import { barSentences, parentKind } from './timelineText';

const TODAY = toDay('2026-11-15');

describe('timeline scale (FR-49-03, FR-49-16)', () => {
  it('fills the track with this month, or the whole plan, and falls back to Month before it has a width', () => {
    expect(scaleFor('thisMonth', 900, { start: 0, end: 0 }, TODAY).pxPerDay).toBe(30);
    expect(scaleFor('thisMonth', 0, { start: 0, end: 0 }, TODAY)).toEqual({ pxPerDay: 6, base: 'month', padding: 14 });
    const fit = scaleFor('fit', 1000, { start: TODAY, end: TODAY + 95 }, TODAY);
    expect(fit.pxPerDay).toBe(10);
    expect(fit.base).toBe('month');
    expect(scaleFor('quarter', 900, { start: 0, end: 0 }, TODAY)).toEqual({ pxPerDay: 3.2, base: 'quarter', padding: 31 });
  });

  it('borrows the nearest fixed zoom for headers and steps zoom in and out', () => {
    expect([baseZoom(30), baseZoom(6), baseZoom(3), baseZoom(1)]).toEqual(['week', 'month', 'quarter', 'year']);
    expect(zoomStep('thisMonth', 1)).toBe('week');
    expect(zoomStep('week', 1)).toBe('week');
    expect(zoomStep('fit', -1)).toBe('year');
    expect(zoomStep('year', -1)).toBe('year');
  });

  it('knows the month and the coming Sunday', () => {
    expect(monthOf(TODAY)).toEqual({ start: toDay('2026-11-01'), end: toDay('2026-11-30') });
    expect(weekEndDay(TODAY)).toBe(TODAY);
    expect(weekEndDay(toDay('2026-11-16'))).toBe(toDay('2026-11-22'));
  });
});

describe('date problems (FR-49-08)', () => {
  const dream = aDream({ id: 1, commitmentStartDate: '2026-10-01', targetDate: '2026-12-31' });
  const goal = aGoal({ id: 10, dreamId: 1, targetDate: '2027-01-10' });
  const steps = [
    aStep({ id: 20, goalId: 10, sequenceNumber: 1, targetDate: '2026-12-20' }),
    aStep({ id: 21, goalId: 10, sequenceNumber: 2, targetDate: '2026-12-01', status: 'COMPLETED' }),
    aStep({ id: 22, goalId: 10, sequenceNumber: 3, targetDate: '2026-11-25' }),
  ];
  const tasks = [aTask({ id: 30, stepId: 20, dueDate: '2026-11-01' }), aTask({ id: 31, stepId: 20, dueDate: '2026-11-02', status: 'COMPLETED' })];
  const { rows } = buildDreamTimeline(dream, [goal], steps, tasks, TODAY);

  it('finds late work, ends after the parent, and steps out of order, skipping completed records', () => {
    const problems = findDateProblems(rows);
    expect(problems.map((problem) => `${problem.kind} ${problem.row.key} ${problem.days}`)).toEqual([
      'after-parent goal-10 10',
      'late task-30 14',
      'out-of-order step-22 6',
    ]);
    expect(problems[0].suggestedEnd).toBe(toDay('2026-12-31'));
    expect(groupDateProblems(problems).map((group) => group.kind)).toEqual(['late', 'after-parent', 'out-of-order']);
  });

  it('ignores archived rows', () => {
    expect(findDateProblems(rows.map((row) => ({ ...row, archived: true })))).toEqual([]);
  });

  it('builds the change a fix saves; a task keeps its length', () => {
    const task = { kind: 'task', id: 30, start: toDay('2026-11-01'), end: toDay('2026-11-05'), startWorkedOut: null } as const;
    expect(endChange(task, toDay('2026-11-20'))).toEqual({ kind: 'task', id: 30, startDate: '2026-11-16', dueDate: '2026-11-20' });
    expect(endChange({ ...task, startWorkedOut: 'task-no-start' }, toDay('2026-11-20')))
      .toEqual({ kind: 'task', id: 30, startDate: null, dueDate: '2026-11-20' });
    expect(endChange({ ...task, kind: 'goal' }, toDay('2026-12-31'))).toEqual({ kind: 'goal', id: 30, targetDate: '2026-12-31' });
  });
});

describe('bar sentences (FR-49-05)', () => {
  const row = (fields: Partial<TimelineRow>): TimelineRow => ({
    key: 'step-1', kind: 'step', id: 1, dreamId: 1, depth: 2, parentKey: 'goal-1', code: 'S-001', title: 'A step',
    start: 10, end: 20, startWorkedOut: null, endWorkedOut: null, status: 'IN_PROGRESS', priority: 'MEDIUM', progress: 0,
    owner: null, overdueDays: 0, blocked: false, blockerReason: null, overrunFrom: null, overrunDetail: null, archived: false,
    hasChildren: false, completedOn: null, ...fields,
  });

  it('says what each mark means, in order', () => {
    expect(barSentences(row({ overdueDays: 2, blocked: true, blockerReason: 'No data', overrunFrom: 17, endWorkedOut: 'from-last-task' }))).toEqual([
      '2 day(s) late', 'Blocked: No data', 'Runs 4 day(s) past its goal', 'End date worked out from its last task',
    ]);
    expect(barSentences(row({ blocked: true, startWorkedOut: 'from-today', endWorkedOut: 'clamped-to-end' }))).toEqual([
      'Blocked', 'No start date yet, so shown from today', 'End date worked out',
    ]);
  });

  it('says when a task was completed against its date', () => {
    expect(barSentences(row({ kind: 'task', completedOn: 18 }))[0]).toMatch(/^Completed on .+, 2 day\(s\) early$/);
    expect(barSentences(row({ kind: 'task', completedOn: 22 }))[0]).toMatch(/^Completed on .+, 2 day\(s\) late$/);
    expect(barSentences(row({ kind: 'task', completedOn: 20, overrunDetail: 'Past the dream' }))).toEqual([expect.stringMatching(/^Completed on [^,]+, [A-Z]/), 'Past the dream']);
  });

  it('reads the parent kind from the key', () => {
    expect(parentKind({ parentKey: 'dream-1' })).toBe('dream');
    expect(parentKind({ parentKey: null })).toBeNull();
  });
});
