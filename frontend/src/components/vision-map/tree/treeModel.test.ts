import { describe, expect, it } from 'vitest';
import { aDream, aGoal, aStep, aTask } from '../../../test/builders';
import {
  attentionCounts, countShown, expandUnder, focusTree, findMatchKeys, flattenRows, foldKeys, indexPlan, isDueThisWeek, isLate, parseList, visibleTree, weekEnd,
  type TreeFilters,
} from './treeModel';

// Wednesday 9 December 2026; the coming Sunday is the 13th.
const TODAY = '2026-12-09';
const dream = aDream({ id: 1 });
const goalA = aGoal({ id: 10, dreamId: 1, title: 'Prepare one concept note', code: 'G-010', sortOrder: 1 });
const goalB = aGoal({ id: 11, dreamId: 1, title: 'Learn AI research tools', code: 'G-011', sortOrder: 0, status: 'COMPLETED' });
const stepA = aStep({ id: 20, goalId: 10, title: 'Search literature', code: 'S-020', sequenceNumber: 2 });
const stepB = aStep({ id: 21, goalId: 10, title: 'Write rationale', code: 'S-021', sequenceNumber: 1, targetDate: '2026-12-01' });
const late = aTask({ id: 30, stepId: 20, title: 'Book the venue', code: 'T-014', dueDate: '2026-12-01' });
const blocked = aTask({ id: 31, stepId: 20, title: 'Ask the library', code: 'T-031', dueDate: '2027-02-01', status: 'BLOCKED' });
const thisWeek = aTask({ id: 32, stepId: 21, title: 'Draft the outline', code: 'T-032', dueDate: '2026-12-13' });
const done = aTask({ id: 33, stepId: 21, title: 'Pick a topic', code: 'T-033', dueDate: '2026-11-01', status: 'COMPLETED' });
const index = indexPlan(dream, [goalA, goalB], [stepA, stepB], [late, blocked, thisWeek, done]);

const filters = (overrides: Partial<TreeFilters> = {}): TreeFilters => ({ priority: '', status: '', quick: [], find: '', today: TODAY, ...overrides });
const titles = (tree: ReturnType<typeof visibleTree>) => tree.flatMap(({ goal, steps }) => [
  goal.title, ...steps.flatMap(({ step, tasks }) => [step.title, ...tasks.map((task) => task.title)]),
]);

describe('the Tree model (BRD 47)', () => {
  it('keeps the saved order: goals and tasks by sort order, steps by sequence', () => {
    expect(index.dreamGoals.map((goal) => goal.id)).toEqual([11, 10]);
    expect(index.stepsOf(10).map((step) => step.id)).toEqual([21, 20]);
  });

  it('reads late, blocked and due this week by the user\'s own date (BR-9, A-03)', () => {
    expect(weekEnd(TODAY)).toBe('2026-12-13');
    expect(weekEnd('2026-12-13')).toBe('2026-12-13');
    expect(isLate('2026-12-08', { status: 'IN_PROGRESS' }, TODAY)).toBe(true);
    expect(isLate('2026-12-08', { status: 'COMPLETED' }, TODAY)).toBe(false);
    expect(isLate('2026-12-08', { status: 'IN_PROGRESS', archived: true }, TODAY)).toBe(false);
    expect(isLate(undefined, { status: 'IN_PROGRESS' }, TODAY)).toBe(false);
    expect(isDueThisWeek(TODAY, { status: 'NOT_STARTED' }, TODAY)).toBe(true);
    expect(isDueThisWeek('2026-12-14', { status: 'NOT_STARTED' }, TODAY)).toBe(false);
  });

  it('shows everything with no filter', () => {
    expect(titles(visibleTree(index, filters()))).toEqual([
      'Learn AI research tools', 'Prepare one concept note', 'Write rationale', 'Draft the outline', 'Pick a topic',
      'Search literature', 'Book the venue', 'Ask the library',
    ]);
  });

  it('Needs attention keeps late and blocked rows with their parents (FR-47-04, AC-47-07)', () => {
    expect(titles(visibleTree(index, filters({ quick: ['attention'] })))).toEqual([
      'Prepare one concept note', 'Write rationale', 'Search literature', 'Book the venue', 'Ask the library',
    ]);
  });

  it('Due this week and Hide completed narrow the same way, and combine', () => {
    expect(titles(visibleTree(index, filters({ quick: ['week'] })))).toEqual(['Prepare one concept note', 'Write rationale', 'Draft the outline']);
    expect(titles(visibleTree(index, filters({ quick: ['hideCompleted'] })))).not.toContain('Pick a topic');
    expect(titles(visibleTree(index, filters({ quick: ['hideCompleted'] })))).not.toContain('Learn AI research tools');
    expect(titles(visibleTree(index, filters({ quick: ['attention', 'week'] })))).toEqual([]);
  });

  it('Find matches a title or a code, with the parents shown (FR-47-03, AC-47-04, AC-47-05)', () => {
    for (const find of ['venue', 'VENUE', 't-014']) {
      const tree = visibleTree(index, filters({ find }));
      expect(titles(tree)).toEqual(['Prepare one concept note', 'Search literature', 'Book the venue']);
      expect(findMatchKeys(tree, dream, find)).toEqual(['t30']);
    }
    expect(findMatchKeys(visibleTree(index, filters({ find: 'zzz' })), dream, 'zzz')).toEqual([]);
  });

  it('keeps the page filters\' meaning: a matching row brings its whole branch', () => {
    expect(titles(visibleTree(index, filters({ status: 'BLOCKED' })))).toEqual(['Prepare one concept note', 'Search literature', 'Ask the library']);
    expect(titles(visibleTree(index, filters({ status: 'COMPLETED' })))).toEqual(['Learn AI research tools', 'Prepare one concept note', 'Write rationale', 'Pick a topic']);
  });

  it('counts late, blocked and due-this-week tasks per step, goal and dream (FR-47-05, FR-47-06)', () => {
    const counts = attentionCounts(index, TODAY);
    expect(counts.dream).toEqual({ late: 1, blocked: 1, week: 1, tasks: 4 });
    expect(counts.goal(10)).toEqual({ late: 1, blocked: 1, week: 1, tasks: 4 });
    expect(counts.step(20)).toEqual({ late: 1, blocked: 1, week: 0, tasks: 2 });
    expect(counts.goal(99)).toEqual({ late: 0, blocked: 0, week: 0, tasks: 0 });
  });

  it('leaves archived branches out of the counts', () => {
    const archived = indexPlan(dream, [goalA], [{ ...stepA, archived: true }], [late]);
    expect(attentionCounts(archived, TODAY).dream.late).toBe(0);
  });

  it('folds the whole Tree in one action (FR-47-02, AC-47-03)', () => {
    expect(foldKeys('expandAll', index)).toEqual([]);
    expect(foldKeys('collapseAll', index)).toEqual(['dream']);
    expect(foldKeys('goalsOnly', index)).toEqual(['g11', 'g10']);
    expect(foldKeys('downToSteps', index)).toEqual(['s21', 's20']);
    const tree = visibleTree(index, filters());
    expect(flattenRows(tree, new Set(['dream'])).map((row) => row.key)).toEqual(['dream']);
    expect(flattenRows(tree, new Set(foldKeys('goalsOnly', index))).map((row) => row.key)).toEqual(['dream', 'g11', 'g10']);
  });

  it('opens a row and everything under it with * (FR-47-16)', () => {
    expect(expandUnder('g10', ['g10', 's20', 's21', 'g11'], index)).toEqual(['g11']);
    expect(expandUnder('dream', ['dream', 'g10', 's20'], index)).toEqual([]);
    expect(expandUnder('s20', ['s20', 's21'], index)).toEqual(['s21']);
  });

  it('reads a pasted list one item per line, without bullets, numbers or blank lines (A-04)', () => {
    expect(parseList('- Search PubMed\n* Search Scholar\n\n1. Save 15 articles\n2) Summarise\n• Table\n[ ] Check\n  plain  ')).toEqual([
      'Search PubMed', 'Search Scholar', 'Save 15 articles', 'Summarise', 'Table', 'Check', 'plain',
    ]);
    expect(parseList('one line')).toEqual(['one line']);
  });
});

describe('focusTree and countShown (BRD 85, FR-85-20, FR-85-23)', () => {
  const tree = [
    { goal: goalA, steps: [{ step: aStep({ id: 20, goalId: 10 }), tasks: [aTask({ id: 30, stepId: 20 }), aTask({ id: 31, stepId: 20 })] }, { step: aStep({ id: 21, goalId: 10 }), tasks: [] }] },
    { goal: goalB, steps: [] },
  ];

  it('keeps the whole tree without a focus', () => {
    expect(focusTree(tree, null)).toBe(tree);
  });

  it('keeps only the focused goal', () => {
    expect(focusTree(tree, { kind: 'goal', id: 11 }).map((node) => node.goal.id)).toEqual([11]);
  });

  it('keeps only the focused step under its goal', () => {
    const focused = focusTree(tree, { kind: 'step', id: 21 });
    expect(focused.map((node) => node.goal.id)).toEqual([10]);
    expect(focused[0].steps.map((node) => node.step.id)).toEqual([21]);
    expect(focusTree(tree, { kind: 'step', id: 99 })).toEqual([]);
  });

  it('counts the goals, steps and tasks shown', () => {
    expect(countShown(tree)).toBe(6);
    expect(countShown([])).toBe(0);
  });
});
