import { afterEach, describe, expect, it } from 'vitest';
import { setCurrentLanguage } from '../../../i18n/translate';
import { aDream, aGoal, aStep, aTask } from '../../../test/builders';
import { buildDreamTimeline, toDay, type TimelineRow } from '../../../utils/timeline';
import { endChange } from './DateProblemsPanel';
import { findDateProblems, groupDateProblems } from './dateProblems';
import { headerCells, labelWidth, readZoom, scaleFor, startOfRange, weekEndDay, zoomStep } from './timelineScale';
import { barSentences, daysInViewText, parentKind } from './timelineText';
import { startWithToday } from './useCalendar';

const TODAY = toDay('2026-11-15');

const NO_PLAN = { start: TODAY, end: TODAY };

describe('timeline scale (FR-49-16, FR-124-09)', () => {
  it.each([['7d', 7, 'day'], ['14d', 14, 'day'], ['1m', 30, 'day'], ['3m', 91, 'week'], ['12m', 365, 'month']] as const)(
    '%s fills the width with %i days and moves by them', (zoom, days, base) => {
      const scale = scaleFor(zoom, 1000, NO_PLAN);
      expect(scale.pxPerDay * days).toBeCloseTo(1000);
      expect(scale).toMatchObject({ base, page: days, daysShown: days });
    });

  it('keeps a day at least 48px wide in 2 weeks, also before the calendar has a width', () => {
    expect(scaleFor('14d', 480, NO_PLAN)).toMatchObject({ pxPerDay: 48, daysShown: 10, page: 14 });
    expect(scaleFor('14d', 0, NO_PLAN)).toMatchObject({ pxPerDay: 48, daysShown: 14 });
  });

  it('fits the whole plan', () => {
    const fit = scaleFor('fit', 1000, { start: TODAY, end: TODAY + 95 });
    expect(fit).toMatchObject({ pxPerDay: 10, base: 'week', daysShown: 100 });
    expect(scaleFor('fit', 1000, { start: TODAY, end: TODAY + 5000 }).base).toBe('quarter');
  });

  it('steps zoom in and out', () => {
    expect(zoomStep('1m', 1)).toBe('14d');
    expect(zoomStep('7d', 1)).toBe('7d');
    expect(zoomStep('fit', -1)).toBe('12m');
    expect(zoomStep('12m', -1)).toBe('12m');
  });

  it('opens an old link on the zoom nearest to the days it showed (FR-124-10)', () => {
    expect(['thisMonth', 'week', 'month', 'quarter', 'year', 'fit', '14d', 'toString', null].map(readZoom))
      .toEqual(['1m', '1m', '3m', '12m', '12m', 'fit', '14d', null, null]);
  });

  it('opens with today after about a third, on a whole week or month in the long zooms', () => {
    expect(startWithToday(TODAY, 14, 'day')).toBe(TODAY - 4);
    expect(startWithToday(TODAY, 91, 'week')).toBe(startOfRange(TODAY - 30, 'week'));
    expect(startOfRange(TODAY, 'week')).toBe(toDay('2026-11-09'));
    expect(startOfRange(TODAY, 'month')).toBe(toDay('2026-11-01'));
  });

  it('knows the coming Sunday, and says the days in view', () => {
    expect(weekEndDay(TODAY)).toBe(TODAY);
    expect(weekEndDay(toDay('2026-11-16'))).toBe(toDay('2026-11-22'));
    expect(daysInViewText(toDay('2026-12-23'), toDay('2027-01-05'))).toBe('Dec 23, 2026 – Jan 5, 2027');
    expect(daysInViewText(toDay('2026-12-01'), toDay('2026-12-14'))).toBe('Dec 1 – Dec 14, 2026');
  });
});

describe('the header of the calendar (FR-124-12)', () => {
  afterEach(() => setCurrentLanguage('en'));
  const range = { start: toDay('2026-12-23'), end: toDay('2027-01-05') };
  const labels = (cells: { label: string }[]) => cells.map((cell) => cell.label);

  it('has the weekday above and the date below, with the month on the first', () => {
    const { top, bottom } = headerCells(range, 'day', 60);
    expect(labels(top).slice(0, 3)).toEqual(['Wed', 'Thu', 'Fri']);
    expect(labels(bottom).slice(7, 11)).toEqual(['30', '31', 'Jan 1', '2']);
  });

  it('puts the month above the date in Month, in place of the weekdays it covers', () => {
    const { top, bottom } = headerCells(range, 'day', 24);
    expect(labels(top)).toContain('Jan');
    expect(labels(bottom)[9]).toBe('1');
    expect(top.reduce((sum, cell) => sum + cell.days, 0)).toBe(14);
  });

  it('has the period above and its parts below in the long zooms', () => {
    const year = { start: toDay('2026-01-01'), end: toDay('2027-12-31') };
    expect(labels(headerCells(year, 'week', 10).top)[0]).toBe('January 2026');
    expect(labels(headerCells(year, 'week', 10).bottom)[1]).toBe('5–11');
    expect(labels(headerCells(year, 'month', 3).bottom).slice(0, 2)).toEqual(['Jan', 'Feb']);
    expect(labels(headerCells(year, 'month', 3).top)).toEqual(['2026', '2027']);
    expect(labels(headerCells(year, 'quarter', 0.5).bottom)[0]).toBe('Q1');
  });

  // AC-124-04: a label that does not fit is left out, never cut.
  it.each(['en', 'km'] as const)('never has a label wider than its cell, in %s', (language) => {
    setCurrentLanguage(language);
    const year = { start: toDay('2026-01-01'), end: toDay('2027-12-31') };
    for (const [base, px] of [['day', 130], ['day', 48], ['day', 22], ['week', 11], ['week', 5], ['month', 2.7], ['month', 1], ['quarter', 0.4]] as const) {
      const { top, bottom } = headerCells(year, base, px);
      expect([...top, ...bottom].filter((cell) => cell.label && labelWidth(cell.label) > cell.days * px)).toEqual([]);
      expect(bottom.some((cell) => cell.label)).toBe(true);
    }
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
      '2 days late', 'Blocked: No data', 'Runs 4 days past its goal', 'End date worked out from its last task',
    ]);
    expect(barSentences(row({ blocked: true, startWorkedOut: 'from-today', endWorkedOut: 'clamped-to-end' }))).toEqual([
      'Blocked', 'No start date yet, so shown from today', 'End date worked out',
    ]);
  });

  it('says when a task was completed against its date', () => {
    expect(barSentences(row({ kind: 'task', completedOn: 18 }))[0]).toMatch(/^Completed on .+, 2 days early$/);
    expect(barSentences(row({ kind: 'task', completedOn: 22 }))[0]).toMatch(/^Completed on .+, 2 days late$/);
    expect(barSentences(row({ kind: 'task', completedOn: 20, overrunDetail: 'Past the dream' }))).toEqual([expect.stringMatching(/^Completed on [^,]+, [A-Z]/), 'Past the dream']);
  });

  it('reads the parent kind from the key', () => {
    expect(parentKind({ parentKey: 'dream-1' })).toBe('dream');
    expect(parentKind({ parentKey: null })).toBeNull();
  });
});
