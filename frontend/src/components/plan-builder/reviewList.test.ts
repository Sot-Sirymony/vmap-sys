import { describe, expect, it } from 'vitest';
import type { DraftIssue, Dream, PlanDraftContent } from '../../types/vision';
import { addSteps, emptyGoal, emptyStep, updateGoal } from './draftModel';
import { planProblems, problemFromIssue } from './problems';
import { acceptedItems, addState, aiProblems, byPlace, fingerprint, isKept } from './reviewList';

const step = { ...emptyStep(), key: 's1', title: 'Search', targetDate: '2027-04-20',
  gaps: [{ key: 'p1', kind: 'KNOWLEDGE' as const, note: 'How', couldStop: false, helpers: ['h1'] }, { key: 'p2', kind: 'MONEY' as const, note: '', couldStop: false }] };
const content: PlanDraftContent = addSteps({ goals: [{ ...emptyGoal(), key: 'g1', title: 'Write', targetDate: '2027-05-31' }] }, 'g1', [step as never]);
const issue = (patch: Partial<DraftIssue>): DraftIssue => ({ kind: 'X', itemKey: 's1', itemType: 'STEP', problem: 'P', fromAi: false, rule: 'R-03', level: 'SHOULD', ...patch });

describe('Before you add (V76)', () => {
  it('a kept item asks again when it changes, not when something else does (FR-76-50)', () => {
    const dream = { id: 5, title: 'Own a home' } as Dream;
    const problem = problemFromIssue(content, issue({}));
    const kept = { [problem.id]: fingerprint(content, problem, dream) };
    expect(acceptedItems(content, kept, [problem], dream)).toEqual([{ rule: 'R-03', kind: 'X', itemKey: 's1' }]);
    expect(isKept(updateGoal(content, 'g1', { title: 'Write more' }), kept, problem, dream)).toBe(true);
    const edited = { goals: content.goals.map((goal) => ({ ...goal, steps: goal.steps.map((item) => ({ ...item, owner: 'Ana' })) })) };
    expect(isKept(edited, kept, problem, dream)).toBe(false);

    const about = problemFromIssue(content, issue({ itemType: 'DREAM', itemKey: 'dream' }));
    const keptDream = { [about.id]: fingerprint(content, about, dream) };
    expect(isKept(content, keptDream, about, dream)).toBe(true);
    expect(isKept(content, keptDream, about, { ...dream, title: 'Own a farm' })).toBe(false);
  });

  it('lists items by place in plan order, and AI items never block (FR-76-45, BR-76-06)', () => {
    const places = byPlace(content, 'Own a home', [
      problemFromIssue(content, issue({})), problemFromIssue(content, issue({ itemType: 'DREAM', itemKey: 'dream' })),
      problemFromIssue(content, issue({ itemType: 'GOAL', itemKey: 'g1' })),
    ]);
    expect(places.map((place) => place.title)).toEqual(['Dream: Own a home', 'Goal: Write', 'Write › Search']);
    expect(aiProblems(content, [issue({ fromAi: true, level: 'MUST' })])[0]).toMatchObject({ id: 'ai:X:s1', level: 'info' });
  });

  it('says why Add plan waits (FR-76-49)', () => {
    const base = { total: 2, busy: false, error: false, current: true, fixing: 0, calls: 0 };
    expect(addState(base)).toEqual({ ready: true, reason: '' });
    expect(addState({ ...base, busy: true }).ready).toBe(false);
    expect(addState({ ...base, total: 0 }).reason).toBe('Nothing new to add');
    expect(addState({ ...base, current: false }).reason).toBe('Checking…');
    expect(addState({ ...base, error: true }).reason).toBe('Could not check your plan.');
    expect(addState({ ...base, fixing: 2, calls: 1 })).toMatchObject({ reason: '2 items need fixing', target: 'pb-needs-fixing' });
    expect(addState({ ...base, calls: 3 })).toMatchObject({ reason: '3 items need your call', target: 'pb-your-call' });
  });

  it('leaves gaps, helpers and risks to the server, and opens the right gap (FR-76-51)', () => {
    expect(planProblems(content, [])).toEqual([]);
    const target = (kind: string, patch: Partial<DraftIssue> = {}) => problemFromIssue(content, issue({ kind, ...patch })).target;
    expect(target('GAP_NO_NOTE')).toMatchObject({ stage: 'STEPS', itemKey: 'p2', field: 'gap' });
    expect(target('HELPER_NO_NAME')).toMatchObject({ itemKey: 'p1', field: 'gap' });
    expect(target('HELPER_NO_NAME', { itemType: 'HELPER', itemKey: 'h9' })).toMatchObject({ stage: 'STEPS', itemKey: 'h9', field: 'role' });
    expect(target('RISK_NO_TITLE', { itemType: 'RISK', itemKey: 'r1' })).toMatchObject({ itemKey: 'r1', field: 'title' });
  });
});
