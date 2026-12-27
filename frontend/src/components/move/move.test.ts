import { describe, expect, it } from 'vitest';
import type { PlanMoveResult } from '../../api/planMoveApi';
import { aDream, aGoal, aStep } from '../../test/builders';
import { moveMessage } from './moveMessage';
import { dreamOf, moveSections, parentTitle, type MoveItem } from './moveTargets';

/** V115 (FR-115-01 to FR-115-06): where an item can go, and what a move says. */
const home = aDream({ id: 1, title: 'Own a home' });
const book = aDream({ id: 2, title: 'Write a book' });
const plan = {
  dreams: [book, home, aDream({ id: 3, title: 'Old dream', archived: true }), aDream({ id: 4, title: 'Done dream', status: 'COMPLETED' })],
  goals: [
    aGoal({ id: 11, dreamId: 1, title: 'Find a place', sortOrder: 1 }),
    aGoal({ id: 10, dreamId: 1, title: 'Save a deposit', sortOrder: 0 }),
    aGoal({ id: 12, dreamId: 2, title: 'Draft', hidden: true }),
    aGoal({ id: 13, dreamId: 1, title: 'Finished goal', status: 'COMPLETED' }),
  ],
  steps: [
    aStep({ id: 21, goalId: 10, title: 'Open an account', sequenceNumber: 2 }),
    aStep({ id: 20, goalId: 10, title: 'Compare loans', sequenceNumber: 1 }),
    aStep({ id: 22, goalId: 12, title: 'Outline', sequenceNumber: 1 }),
    aStep({ id: 23, goalId: 10, title: 'Archived step', archived: true }),
    aStep({ id: 24, goalId: 13, title: 'Under a finished goal' }),
  ],
};
const item = (kind: MoveItem['kind'], parentId: number): MoveItem => ({ kind, id: 99, title: 'It', parentId });
const names = (sections: ReturnType<typeof moveSections>) => sections.map((section) =>
  [section.key, ...section.groups.map((group) => [group.title, ...group.targets.map((target) => target.title)])]);

describe('moveSections', () => {
  it('offers a task the steps of this dream first, by goal, then the other dreams', () => {
    expect(names(moveSections(item('task', 20), plan))).toEqual([
      ['here', ['Save a deposit', 'Open an account']],
      ['other', ['Write a book › Draft', 'Outline']],
    ]);
  });

  it('offers a step the goals in the order of the plan, and marks a hidden one', () => {
    const sections = moveSections(item('step', 12), plan);
    expect(names(sections)).toEqual([['other', ['Own a home', 'Save a deposit', 'Find a place']]]);
    expect(moveSections(item('step', 11), plan)[1].groups[0].targets).toEqual([{ id: 12, title: 'Draft', hidden: true }]);
  });

  it('offers a goal the other dreams that are open', () => {
    expect(names(moveSections(item('goal', 1), plan))).toEqual([['other', [null, 'Write a book']]]);
  });

  it('finds by the name of the place or of its goal', () => {
    expect(names(moveSections(item('task', 20), plan, ' OUT '))).toEqual([['other', ['Write a book › Draft', 'Outline']]]);
    expect(names(moveSections(item('task', 20), plan, 'deposit'))).toEqual([['here', ['Save a deposit', 'Open an account']]]);
    expect(moveSections(item('task', 20), plan, 'nothing like it')).toEqual([]);
  });

  it('names the present parent, and the dream a place belongs to', () => {
    expect(parentTitle(item('task', 20), plan)).toBe('Compare loans');
    expect(parentTitle(item('step', 77), plan)).toBe('');
    expect([dreamOf('goal', 2, plan), dreamOf('step', 12, plan), dreamOf('task', 22, plan), dreamOf('task', 77, plan)]).toEqual([2, 2, 2, undefined]);
  });
});

describe('moveMessage', () => {
  const moved: PlanMoveResult = {
    kind: 'STEP', id: 21, parentId: 11, parentTitle: 'Find a place', position: 4, count: 4, removedLinks: [], later: null, parents: [], undo: 'x',
  };

  it('names the new place', () => {
    expect(moveMessage(moved)).toBe('Moved to "Find a place", as step 4 of 4.');
  });

  it('says in one line each what changed with it, and leaves small changes out', () => {
    const parent = (kind: 'GOAL' | 'DREAM', title: string, before: number, after: number, reopened = false) => (
      { kind, id: 1, title, progressBefore: before, progressAfter: after, reopened });
    expect(moveMessage({
      ...moved,
      removedLinks: [{ stepId: 21, title: 'Open an account', afterStepId: 20, afterTitle: 'Compare loans' }],
      later: { date: '2030-03-05', parentDate: '2030-02-01' },
      parents: [parent('GOAL', 'Save a deposit', 50, 40), parent('GOAL', 'Find a place', 100, 95, true), parent('DREAM', 'Own a home', 80, 20)],
    }).split('\n')).toEqual([
      'Moved to "Find a place", as step 4 of 4.',
      '"Open an account" no longer starts after "Compare loans".',
      'It ends on Mar 5, 2030, later than "Find a place" (Feb 1, 2030). Its dates stay.',
      '"Save a deposit" went from 50% to 40%.',
      '"Find a place" is open again.',
    ]);
  });
});
