import { describe, expect, it } from 'vitest';
import { bringBack, hasDraftItem } from './draftFixes';
import { emptyGoal, emptyStep } from './draftModel';

describe('V113: Undo after Discard draft (FR-113-07)', () => {
  it('brings the draft back first and keeps the goal typed since', () => {
    const old = { ...emptyGoal(), title: 'Save' };
    const typed = { ...emptyGoal(), title: 'New idea' };
    expect(bringBack({ goals: [old] }, { goals: [typed] }).goals.map((goal) => goal.title)).toEqual(['Save', 'New idea']);
  });

  it('puts new steps under the same goal of the plan, and adds nothing twice', () => {
    const before = { ...emptyGoal(), existingId: 7, steps: [{ ...emptyStep(), title: 'Old step' }] };
    const since = { ...emptyGoal(), existingId: 7, steps: [{ ...emptyStep(), title: 'New step' }] };
    const back = bringBack({ goals: [before] }, { goals: [since, before] });
    expect(back.goals).toHaveLength(1);
    expect(back.goals[0].steps.map((step) => step.title)).toEqual(['Old step', 'New step']);
  });
});

describe('V113: a kept suggestion whose item is gone is left out (FR-113-10)', () => {
  it('knows the goals and steps of the draft', () => {
    const step = { ...emptyStep(), title: 'Call' };
    const goal = { ...emptyGoal(), steps: [step] };
    expect(hasDraftItem({ goals: [goal] }, goal.key)).toBe(true);
    expect(hasDraftItem({ goals: [goal] }, step.key)).toBe(true);
    expect(hasDraftItem({ goals: [goal] }, 'gone')).toBe(false);
  });
});
