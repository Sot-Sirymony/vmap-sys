import { describe, expect, it } from 'vitest';
import type { DraftGap, DraftGapHelper, HelpersAndRisks, PlanDraftContent, VisionStep } from '../../types/vision';
import {
  MAX_GAP_HELPERS, acceptedGaps, addSteps, addSuggestedGaps, allGaps, answerNeeds, approveGap, emptyGap, emptyGoal, emptyStep, fits,
  gapsFromAnswer, ideasFromAnswer, mergeWithNext, onStep, openOldDraft, planItems, putHelper, removeGap, sameHelper, saveGap, stepsFromSuggestions,
  suggestDates, waitingInALoop,
} from './draftModel';

const draft = (steps: object[] = [{}, {}], rest: Partial<PlanDraftContent> = {}): PlanDraftContent => addSteps(
  { goals: [{ ...emptyGoal(), key: 'g1', title: 'Save a deposit', targetDate: '2027-06-30' }], ...rest }, 'g1',
  steps.map((patch, index) => ({ ...emptyStep(), key: `s${index + 1}`, title: `Step ${index + 1}`, ...patch })));
const stepsOf = (content: PlanDraftContent) => content.goals[0].steps;
const gap = (patch: Partial<DraftGap> = {}): DraftGap => ({ ...emptyGap(), key: 'p1', kind: 'MONEY', note: 'A deposit', ...patch });
const person = (name: string, patch: Partial<DraftGapHelper> = {}): DraftGapHelper => ({ key: `h-${name}`, kind: 'PERSON', name, ...patch });

describe('V76 gaps on a draft step', () => {
  it('saves, changes, approves and removes a gap, and says what the step is missing (FR-76-05, FR-76-06)', () => {
    let content = saveGap(draft(), 's1', gap({ note: '  A deposit ' }));
    expect(stepsOf(content)[0]).toMatchObject({ needsAnswer: 'MISSING', gaps: [{ note: 'A deposit', kind: 'MONEY' }] });
    content = saveGap(content, 's1', gap({ note: 'More money' }));
    expect(stepsOf(content)[0].gaps).toHaveLength(1);
    expect(planItems(content).find((item) => item.key === 's1')?.resources).toBe('More money');

    content = addSuggestedGaps(content, [{ stepKey: 's1', gap: gap({ key: 'p2', note: 'Time', requestId: 4 }) },
      { stepKey: 's1', gap: gap({ key: 'p3', note: 'more  money', requestId: 4 }) }]);
    expect(stepsOf(content)[0].gaps?.map((item) => item.key)).toEqual(['p1', 'p2']);
    expect(acceptedGaps(stepsOf(content)[0]).map((item) => item.key)).toEqual(['p1']);
    content = approveGap(content, 'p2');
    expect(allGaps(content).map((item) => item.gap.key)).toEqual(['p1', 'p2']);
    // Writing a suggested gap counts as editing it.
    expect(stepsOf(saveGap(content, 's1', { ...gap({ key: 'p2', requestId: 4 }) }))[0].gaps?.[1].edited).toBe(true);
    content = removeGap(content, 'p1');
    expect(stepsOf(content)[0].gaps?.map((item) => item.key)).toEqual(['p2']);
    expect(stepsOf(answerNeeds(content, 's1', 'YES'))[0]).toMatchObject({ needsAnswer: 'YES', gaps: [] });
    expect(stepsOf(answerNeeds(content, 's1', 'MISSING'))[0].gaps).toHaveLength(1);
  });

  it('keeps at most three suggested gaps on a step', () => {
    const found = ['a', 'b', 'c', 'd'].map((note) => ({ stepKey: 's1', gap: gap({ key: note, note, requestId: 1 }) }));
    expect(stepsOf(addSuggestedGaps(draft(), found))[0].gaps).toHaveLength(3);
  });

  it('puts a gap on a step already in the plan through its place in the draft', () => {
    const saved = { id: 9, goalId: 1, title: 'Ask the bank', owner: 'Me', priority: 'HIGH' } as VisionStep;
    const content = onStep(draft([]), 'g1', { saved }, (next, key) => saveGap(next, key, gap()));
    expect(stepsOf(content)[0]).toMatchObject({ existingId: 9, gaps: [{ key: 'p1' }] });
    expect(stepsOf(onStep(content, 'g1', { saved }, (next, key) => removeGap(answerNeeds(next, key, 'MISSING'), 'p1')))).toHaveLength(1);
  });

  it('takes each helper once, up to ten, and moves an idea to the helpers (FR-76-07)', () => {
    let next = putHelper(gap({ ideas: [person('Dara')] }), person('Dara'));
    expect(next).toMatchObject({ helpers: [{ name: 'Dara' }], ideas: [] });
    next = putHelper(next, person('dara ', { key: 'other' }));
    expect(next.helpers).toHaveLength(1);
    for (let index = 0; index < 12; index++) {
      next = putHelper(next, person(`P${index}`));
    }
    expect(next.helpers).toHaveLength(MAX_GAP_HELPERS);
    expect(sameHelper(person('A', { partnerId: 1 }), person('B', { partnerId: 1 }))).toBe(true);
    expect(sameHelper(person('A', { helperId: 1 }), person('A'))).toBe(false);
    expect(fits('MONEY', 'FINANCIAL')).toBe(true);
    expect(fits('SYSTEM', 'OTHER')).toBe(false);
  });

  it('finds the steps that wait for each other, and only those (FR-76-03)', () => {
    const steps = stepsOf(draft([{ startsAfterKey: 's2' }, { startsAfterKey: 's1' }, { startsAfterKey: 's1' }]));
    expect([...waitingInALoop(steps)]).toEqual(['s1', 's2']);
    expect(waitingInALoop(stepsOf(draft([{ startsAfterKey: 'saved:4' }]))).size).toBe(0);
  });

  it('dates a step after a later one it waits for, and ends when steps wait for each other', () => {
    const content = suggestDates(draft([{ startsAfterKey: 's2' }, {}]), null, '2027-01-01').content;
    const [first, second] = stepsOf(content);
    expect(first.targetDate! >= second.targetDate!).toBe(true);
    expect(suggestDates(draft([{ startsAfterKey: 's2' }, { startsAfterKey: 's1' }]), null, '2027-01-01').filled).toBe(2);
  });

  it('keeps the gaps of both steps when they are merged', () => {
    const content = draft([{ gaps: [gap()] }, { gaps: [gap({ key: 'p2', note: 'Time' })] }]);
    expect(stepsOf(mergeWithNext(content, { goalKey: 'g1', stepKey: 's1' }))[0]).toMatchObject({ needsAnswer: 'MISSING', gaps: [{ key: 'p1' }, { key: 'p2' }] });
  });
});

describe('V76 suggestions', () => {
  it('keeps the reason and turns resources and people into suggested gaps (FR-76-02)', () => {
    const [step] = stepsFromSuggestions([{ title: 'Compare loans', reason: 'You need the best rate', people: 'Loan officer', resources: 'x'.repeat(230) }], 7);
    expect(step.reason).toBe('You need the best rate');
    expect(step.resources ?? null).toBeNull();
    expect(step.gaps).toMatchObject([
      { kind: null, note: 'x'.repeat(200), description: 'x'.repeat(230), requestId: 7 },
      { kind: 'PARTNER', note: 'Loan officer', ideas: [{ kind: 'PERSON', role: 'Loan officer' }] },
    ]);
    expect(acceptedGaps(step)).toEqual([]);
  });

  const answer: HelpersAndRisks = {
    requestId: 3,
    helpers: [{ role: 'Mortgage adviser', supportType: 'FINANCIAL', forKey: 's1', reason: 'Loans',
      matches: [{ partnerId: 11, name: 'Sokha Chan', role: 'Adviser', supportType: 'FINANCIAL', status: 'ACTIVE' }] }],
    risks: [
      { title: 'Deposit takes longer', obstacleType: 'MONEY', severity: 'HIGH', helperType: 'FINANCIAL', fromFears: true, forKey: 's1', solution: 'Save weekly' },
      { title: 'Odd one', obstacleType: 'STRANGE', severity: 'LOW', helperType: 'OTHER', fromFears: false, forKey: 's2' },
      { title: 'About the goal', obstacleType: 'TIME', severity: 'LOW', helperType: 'OTHER', fromFears: false, forKey: null },
    ],
    resources: [{ kind: 'FUNDING', name: 'First home fund', url: 'https://example.org', why: 'Grants', checkBeforeUse: true },
      { kind: 'BOOK', name: 'Home buying basics', checkBeforeUse: true }],
  };

  it('turns risks on steps into gaps to approve, with helpers and resources as ideas (FR-76-09)', () => {
    const found = gapsFromAnswer(answer);
    expect(found.map((item) => item.stepKey)).toEqual(['s1', 's2']);
    expect(found[0].gap).toMatchObject({ kind: 'MONEY', couldStop: true, fromFears: true, solution: 'Save weekly', requestId: 3 });
    expect(found[0].gap.ideas?.map((idea) => idea.partnerId ?? idea.name)).toEqual([11, 'Mortgage adviser', 'First home fund', 'Home buying basics']);
    expect(found[1].gap).toMatchObject({ kind: 'OTHER', couldStop: false, ideas: [] });
  });

  it('gives every helper and resource as ideas for one gap, the user\'s own partners first', () => {
    expect(ideasFromAnswer(answer)).toMatchObject([{ partnerId: 11 }, { name: 'Mortgage adviser' }, { kind: 'FUNDING', checkBeforeUse: true }, { kind: 'BOOK' }]);
  });
});

describe('V76 old drafts (FR-76-14)', () => {
  const risk = { key: 'r1', title: 'Prices go up', obstacleType: 'MONEY', severity: 'HIGH', solution: 'Buy early', linkKey: 's1' };
  const helper = { key: 'o1', role: 'Adviser', supportType: 'ADVISOR', name: 'Dara' };

  it('returns a new draft as it is', () => {
    const content = draft();
    expect(openOldDraft(content)).toBe(content);
  });

  it('opens resources and the kind of gap as one gap, keeping long text whole', () => {
    const content = openOldDraft(draft([{ resources: 'A laptop', gapKind: 'SYSTEM' }, { resources: 'y'.repeat(300) }]));
    expect(stepsOf(content)[0]).toMatchObject({ resources: null, gapKind: null, needsAnswer: 'MISSING', gaps: [{ kind: 'SYSTEM', note: 'A laptop', description: null }] });
    expect(stepsOf(content)[1].gaps?.[0]).toMatchObject({ kind: null, note: 'y'.repeat(200), description: 'y'.repeat(300) });
    expect(openOldDraft(content)).toBe(content);
  });

  it('opens a risk as a gap on its step, with the helper picked for it', () => {
    const content = openOldDraft(draft([{}], { risks: [{ ...risk, helperKey: 'o1', requestId: 4 }], helpers: [helper] }));
    expect(acceptedGaps(stepsOf(content)[0])).toMatchObject([{ note: 'Prices go up', couldStop: true, solution: 'Buy early', helpers: [{ name: 'Dara', role: 'Adviser' }] }]);
    expect(content).toMatchObject({ risks: [], helpers: [] });
  });

  it('puts one helper on every risk that named it', () => {
    const content = openOldDraft(draft([{}, {}], { helpers: [helper], risks: [{ ...risk, helperKey: 'o1' }, { ...risk, key: 'r2', linkKey: 's2', helperKey: 'o1' }] }));
    expect(allGaps(content).map((item) => item.gap.helpers?.[0].name)).toEqual(['Dara', 'Dara']);
  });

  it('puts a helper of the step on its first gap, and keeps a partner link', () => {
    const content = openOldDraft(draft([{ resources: 'Advice' }], { helpers: [{ ...helper, linkKey: 's1', partnerId: 11, partnerName: 'Sokha' }] }));
    expect(stepsOf(content)[0].gaps?.[0].helpers).toMatchObject([{ partnerId: 11, name: 'Sokha' }]);
    expect(content.helpers).toEqual([]);
  });

  it('makes the new step an old risk asked for', () => {
    const content = openOldDraft(draft([], { risks: [{ ...risk, linkKey: 'newstep:g1' }] }));
    expect(stepsOf(content)).toMatchObject([{ title: 'Deal with: Prices go up', owner: 'Me', priority: 'HIGH', targetDate: '2027-06-30', gaps: [{ note: 'Prices go up' }] }]);
  });

  it('keeps a risk with no step and a helper for the whole dream where they can be seen', () => {
    const content = draft([{}], { risks: [{ ...risk, linkKey: null }], helpers: [helper] });
    expect(openOldDraft(content)).toBe(content);
  });
});
