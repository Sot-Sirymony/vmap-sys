import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { suggestGoals } from '../../api/aiPlanApi';
import type { Dream, Goal, GoalSuggestions, PlanDraftContent, VisionStep } from '../../types/vision';
import { GoalsStage } from './GoalsStage';
import { type DraftUpdate, emptyGoal, emptyStep, goalFromSuggestion, restoreGoal, syncWithPlan } from './draftModel';
import { MISSING_QUESTION, afterDream, answersWithCoverage, measureState } from './goalStep';

vi.mock('../../api/aiPlanApi', () => ({ suggestGoals: vi.fn(), ratePlanAnswer: vi.fn() }));

const dream = {
  id: 5, title: 'Run a 10 km race', whyImportant: 'Health', successDefinition: 'Run a 10 km race', targetDate: '2027-06-01', archived: false,
} as Dream;

type Extra = Partial<React.ComponentProps<typeof GoalsStage>>;

function Harness({ initial, aiReady = true, extra = {}, theDream = dream }: {
  initial: PlanDraftContent; aiReady?: boolean; extra?: Extra; theDream?: Dream;
}) {
  const [content, setContent] = useState(initial);
  const change = (update: DraftUpdate) => setContent((current) => (typeof update === 'function' ? update(current) : update));
  return (
    <MemoryRouter>
      <GoalsStage dream={theDream} content={content} onChange={change} token="t" language="en" aiReady={aiReady} {...extra} />
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
  );
}

const draft = () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}') as PlanDraftContent;
const goal = (patch: Partial<ReturnType<typeof emptyGoal>> = {}) => ({ ...emptyGoal(), ...patch });

describe('Build my plan, V58 step 3 Goals', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(suggestGoals).mockReset();
  });

  it('keeps the dream in view, and links to step 1 when it has no success line (FR-58-01, AC-58-01, Q-58-4)', async () => {
    const onEditDream = vi.fn();
    const { unmount } = render(<Harness initial={{ goals: [goal({ key: 'g1', title: 'Build up to 5 km' })] }} />);
    const strip = screen.getByTestId('goals-dream-strip');
    expect(within(strip).getByText('Done when: Run a 10 km race')).toBeInTheDocument();
    expect(within(strip).getByText(/^By [A-Z][a-z]{2} \d+(, 2027)?$/)).toBeInTheDocument();
    unmount();

    render(<Harness initial={{ goals: [goal({ key: 'g1', title: 'Build up to 5 km' })] }} extra={{ onEditDream }}
      theDream={{ ...dream, successDefinition: '', targetDate: undefined } as unknown as Dream} />);
    expect(screen.getByText('No date yet')).toBeInTheDocument();
    expect(screen.getByText(/Add your dream's success line to check this/)).toBeInTheDocument();
    await userEvent.click(within(screen.getByTestId('goals-dream-strip')).getByRole('button', { name: 'Add it' }));
    expect(onEditDream).toHaveBeenCalled();
  });

  it('counts goals and warns past five new ones (FR-58-02, AC-58-04)', () => {
    render(<Harness initial={{ goals: Array.from({ length: 6 }, (_, index) => goal({ key: `g${index}`, title: `Goal ${index}` })) }} />);
    expect(screen.getByText('6 goals · 2 to 5 usually work best')).toBeInTheDocument();
    expect(screen.getByText('More than five can spread you thin. Merge or remove some?')).toBeInTheDocument();
  });

  it('hints at a measure that could be clearer, and fixes a date after the dream in one tap (FR-58-03 to 05, AC-58-02, AC-58-03)', async () => {
    const onMoveDreamDate = vi.fn();
    render(<Harness initial={{ goals: [goal({ key: 'g1', title: 'Train', successCriteria: 'be fitter', targetDate: '2027-09-01' })] }}
      extra={{ onMoveDreamDate }} />);
    expect(screen.getByText('Could be clearer: add a number or a clear test. Example: 3 clients signed')).toBeInTheDocument();
    await userEvent.clear(screen.getByRole('textbox', { name: "How you'll know it's done" }));
    expect(screen.getByText('A number, a date or a test someone could check')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: "How you'll know it's done" }), 'Run 5 km without stopping');
    expect(screen.queryByText(/Could be clearer/)).not.toBeInTheDocument();

    const late = screen.getByTestId('goal-late-g1');
    expect(within(late).getByText("This is after your dream's date.")).toBeInTheDocument();
    await userEvent.click(within(late).getByRole('button', { name: /^Move the dream to / }));
    expect(onMoveDreamDate).toHaveBeenCalledWith('2027-09-01');
    await userEvent.click(within(late).getByRole('button', { name: /^Use / }));
    expect(draft().goals[0].targetDate).toBe('2027-06-01');
    expect(screen.queryByTestId('goal-late-g1')).not.toBeInTheDocument();
    expect(screen.getByText(/^By .* at the latest$/)).toBeInTheDocument();
  });

  it('shows why a goal was suggested, marks a stretch goal, and keeps the reason in the draft (FR-58-06, FR-58-07, AC-58-06, AC-58-07)', async () => {
    vi.mocked(suggestGoals).mockResolvedValue({ requestId: 3, goals: [
      { title: 'Run three times a week', priority: 'HIGH', moonshot: false, reason: 'Steady running builds the base.', description: 'Short runs.' },
      { title: 'Run a half marathon', priority: 'MEDIUM', moonshot: true, reason: 'A bigger finish line.' },
    ] });
    render(<Harness initial={{ goals: [] }} />);
    expect(screen.getByText(/Suggest a stretch goal: a bolder goal that would make the dream bigger/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Suggest goals' }));
    expect(await screen.findByText('Why this goal: Steady running builds the base.')).toBeInTheDocument();
    expect(screen.getByText('Stretch')).toBeInTheDocument();
    expect(draft().goals[0].reason).toBe('Steady running builds the base.');
    await userEvent.click(screen.getByRole('button', { name: 'Edit Run three times a week' }));
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Short runs.');
  });

  it('labels Keep, and says when nothing can change (FR-58-08, FR-58-09)', async () => {
    const suggestion = { ...goalFromSuggestion({ title: 'Run three times a week', priority: 'HIGH', moonshot: false }, 1), key: 'g1' };
    render(<Harness initial={{ goals: [suggestion] }} />);
    const keep = screen.getByRole('button', { name: 'Keep' });
    expect(keep).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(keep);
    expect(screen.getByRole('button', { name: 'Kept' })).toHaveAttribute('aria-pressed', 'true');
    expect(draft().goals[0].locked).toBe(true);
    expect(screen.getByRole('button', { name: 'Change suggestions' })).toBeDisabled();
    expect(screen.getByText('Nothing to change: every suggestion is edited or kept.')).toBeInTheDocument();
  });

  it('shows placeholders while waiting, and Cancel ignores a late answer (FR-58-10, AC-58-05)', async () => {
    let answer: (value: GoalSuggestions) => void = () => undefined;
    vi.mocked(suggestGoals).mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    render(<Harness initial={{ goals: [] }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Suggest goals' }));
    expect(screen.getByTestId('goals-skeleton')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText(/Usually under 30 seconds/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByTestId('goals-skeleton')).not.toBeInTheDocument();
    answer({ requestId: 4, goals: [{ title: 'Too late', priority: 'LOW', moonshot: false }] });
    await Promise.resolve();
    expect(screen.queryByText('Too late')).not.toBeInTheDocument();
    expect(draft().goals).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Suggest goals' })).toBeEnabled();
  });

  it('says what the question\'s answer is for (FR-58-17)', async () => {
    vi.mocked(suggestGoals).mockResolvedValue({ goals: [], clarifyingQuestion: 'How far can you run now?', requestId: 1 });
    render(<Harness initial={{ goals: [] }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Suggest goals' }));
    expect(await screen.findByText('How far can you run now?')).toBeInTheDocument();
    expect(screen.getByText('Your answer is kept for later suggestions.')).toBeInTheDocument();
  });

  it('asks whether the goals add up, and sends what is missing with the next suggestion (FR-58-12, AC-58-09)', async () => {
    vi.mocked(suggestGoals).mockResolvedValue({ requestId: 7, goals: [{ title: 'Follow a training plan', priority: 'HIGH', moonshot: false }] });
    render(<Harness initial={{ goals: [goal({ key: 'g1', title: 'Buy shoes' }), goal({ key: 'g2', title: 'Run 5 km' })] }} />);
    const coverage = screen.getByTestId('goals-coverage');
    expect(within(coverage).getByText("If all 2 goals are done, will this be true: 'Run a 10 km race'?")).toBeInTheDocument();
    await userEvent.click(within(coverage).getByRole('button', { name: 'Not yet' }));
    expect(draft().goalsCover).toBe('NOT_YET');
    await userEvent.type(within(coverage).getByRole('textbox', { name: 'What is still missing?' }), 'nothing about a training plan');
    expect(draft().coverageNote).toBe('nothing about a training plan');
    await userEvent.click(within(coverage).getByRole('button', { name: 'Suggest a goal for this' }));
    expect(suggestGoals).toHaveBeenLastCalledWith('t', 5, 'en', false, {
      answers: [{ question: MISSING_QUESTION, answer: 'nothing about a training plan' }],
    });
    expect(await screen.findByText('Follow a training plan')).toBeInTheDocument();
    await userEvent.click(within(screen.getByTestId('goals-coverage')).getByRole('button', { name: 'Yes' }));
    expect(draft().goalsCover).toBe('YES');
  });

  it('removes a goal with its new steps, and Undo puts it back in its place (FR-58-13, AC-58-11)', async () => {
    const withSteps = goal({ key: 'g2', title: 'Run 5 km', steps: [emptyStep(), emptyStep()] });
    render(<Harness initial={{ goals: [goal({ key: 'g1', title: 'Buy shoes' }), withSteps, goal({ key: 'g3', title: 'Race day' })] }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Run 5 km' }));
    expect(draft().goals.map((item) => item.key)).toEqual(['g1', 'g3']);
    expect(screen.getByText("Removed 'Run 5 km' and its 2 new steps.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(draft().goals.map((item) => item.key)).toEqual(['g1', 'g2', 'g3']);
    expect(draft().goals[1].steps).toHaveLength(2);
  });

  it('numbers goals and moves them up and down (FR-58-11)', async () => {
    render(<Harness initial={{ goals: [goal({ key: 'g1', title: 'Buy shoes' }), goal({ key: 'g2', title: 'Run 5 km' })] }} />);
    expect(screen.getByText('Goal 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move Buy shoes up' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Move Buy shoes down' }));
    expect(draft().goals.map((item) => item.title)).toEqual(['Run 5 km', 'Buy shoes']);
  });

  it('shows goals already in the plan with their details and Add steps (FR-58-14, AC-58-12)', async () => {
    const onAddSteps = vi.fn();
    const planGoals = [{ id: 11, dreamId: 5, title: 'Buy shoes', successCriteria: 'Shoes bought', status: 'IN_PROGRESS', archived: false,
      targetDate: '2027-02-01', priority: 'HIGH' } as unknown as Goal];
    const planSteps = [{ id: 1, goalId: 11, archived: false } as VisionStep, { id: 2, goalId: 11, archived: true } as VisionStep];
    const initial = syncWithPlan({ goals: [] }, 5, planGoals);
    render(<Harness initial={initial} extra={{ planGoals, planSteps, onAddSteps }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Already in your plan (1)' }));
    const row = screen.getByTestId('goals-existing');
    expect(within(row).getByText(/Shoes bought · By .* · 1 step$/)).toBeInTheDocument();
    await userEvent.click(within(row).getByRole('button', { name: 'Add steps to Buy shoes' }));
    expect(onAddSteps).toHaveBeenCalledWith(initial.goals[0].key);
  });

  it('works without AI: Add a goal opens a card on the Goal field, with hints (FR-58-15, AC-58-13)', async () => {
    render(<Harness initial={{ goals: [] }} aiReady={false} />);
    // V99 (FR-99-18): the page says it once, so the stage does not.
    expect(screen.queryByText(/AI suggestions are off/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Suggest goals' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change suggestions' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add a goal' }));
    expect(screen.getByRole('textbox', { name: 'Goal' })).toHaveFocus();
    expect(screen.getByText('A result, not an activity. Example: Land my first two paying clients')).toBeInTheDocument();
  });

  it('checks measures, dates and coverage notes by rule (FR-58-04, FR-58-05)', () => {
    expect(measureState('')).toBe('MISSING');
    expect(measureState('be fitter')).toBe('COULD_BE_CLEARER');
    expect(measureState('3 clients signed')).toBe('CLEAR');
    expect(measureState('Finish without walking')).toBe('CLEAR');
    expect(measureState('bypass the fear')).toBe('COULD_BE_CLEARER');
    expect(measureState('ប្រឡងជាប់')).toBe('CLEAR');
    expect(afterDream('2027-07-01', '2027-06-01')).toBe(true);
    expect(afterDream('2027-06-01', '2027-06-01')).toBe(false);
    expect(afterDream('2027-07-01', null)).toBe(false);
    const content: PlanDraftContent = { goals: [], goalsCover: 'NOT_YET', coverageNote: ' rest days ' };
    expect(answersWithCoverage(content, [{ question: 'Why?', answer: 'Health' }])).toEqual([
      { question: 'Why?', answer: 'Health' }, { question: MISSING_QUESTION, answer: 'rest days' }]);
    expect(answersWithCoverage({ ...content, goalsCover: 'YES' }, [])).toEqual([]);
  });

  it('keeps the plan\'s goal order and restores removed goals in place (FR-58-11, FR-58-13)', () => {
    const planGoals = [
      { id: 2, dreamId: 5, title: 'Second', sortOrder: 1, archived: false },
      { id: 1, dreamId: 5, title: 'First', sortOrder: 0, archived: false },
      { id: 3, dreamId: 5, title: 'Unordered', archived: false },
    ] as unknown as Goal[];
    expect(syncWithPlan({ goals: [] }, 5, planGoals).goals.map((item) => item.title)).toEqual(['First', 'Second', 'Unordered']);
    const a = goal({ key: 'a' });
    const b = goal({ key: 'b' });
    const content = { goals: [a] };
    expect(restoreGoal(content, b, 0).goals.map((item) => item.key)).toEqual(['b', 'a']);
    expect(restoreGoal(content, a, 0)).toBe(content);
  });
});
