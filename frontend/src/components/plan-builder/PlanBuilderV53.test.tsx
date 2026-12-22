import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { DraftIssue, Dream, PlanDraftContent } from '../../types/vision';
import { ApproveAll, ReviewableItem } from './parts';
import { GoalSwitcher, nextGoalKey } from './GoalSwitcher';
import { StepsStage, stepDetailsLine } from './StepsStage';
import {
  type DraftUpdate, addSteps, addTask, approveItems, awaitsApproval, currentStage, emptyGoal, emptyStep, emptyTask, stepFromSuggestion,
  suggestDates, undatedItems,
} from './draftModel';
import { fieldId, issueStage, locateKey, planProblems, stageMarks, visibleProblems } from './problems';
import { useLeaveGuard } from './useLeaveGuard';

vi.mock('../../api/aiPlanApi', () => ({ suggestSteps: vi.fn(), suggestDraftGoalSteps: vi.fn(), ratePlanAnswer: vi.fn() }));

vi.mock('../../api/partnerApi', () => ({ listPartners: vi.fn().mockResolvedValue({ content: [] }) }));
vi.mock('../../api/helperApi', () => ({ listHelpers: vi.fn().mockResolvedValue({ content: [] }) }));

const dream = { id: 5, title: 'Become a researcher', whyImportant: 'Impact', successDefinition: 'Published', targetDate: '2027-12-31' } as Dream;

function draft(): PlanDraftContent {
  const goal = { ...emptyGoal(), key: 'g1', title: 'Prepare a concept note', targetDate: '2027-03-31' };
  const other = { ...emptyGoal(), key: 'g2', title: 'Learn the tools', targetDate: '2027-02-28' };
  let content = addSteps({ goals: [goal, other] }, 'g1', [
    { ...emptyStep(), key: 's1', title: 'Search literature', complex: true },
    { ...emptyStep(), key: 's2', title: 'Write rationale', startsAfterKey: 's1' },
  ]);
  content = addTask(content, 'g1', 's1', { ...emptyTask(), key: 't1', title: 'Search PubMed' });
  return content;
}

const issue = (patch: Partial<DraftIssue>): DraftIssue => ({ kind: 'X', itemKey: 's1', problem: 'Problem', fromAi: false, ...patch });

describe('Build my plan, V53 model', () => {
  it('maps every old stage to the six (FR-53-01)', () => {
    expect(['CLARIFY', 'INNER', 'GOALS', 'STEPS', 'HELPERS', 'TASKS', 'DATES', 'SCHEDULE', 'REVIEW', 'DREAM', 'WHEN'].map((stage) =>
      currentStage(stage as never))).toEqual(['DREAM', 'INNER', 'GOALS', 'STEPS', 'STEPS', 'TASKS', 'WHEN', 'WHEN', 'REVIEW', 'DREAM', 'WHEN']);
  });

  it('puts each server problem on the stage that holds its field, without repeating the field checks (FR-53-05)', () => {
    const content = draft();
    expect(locateKey(content, 't1')).toEqual({ goalKey: 'g1', kind: 'TASK', stepKey: 's1' });
    expect(locateKey(content, 'nope')).toEqual({ kind: null });
    expect(issueStage(content, issue({ kind: 'INNER_SKIPPED', itemType: 'DREAM', itemKey: 'inner' }))).toBe('INNER');
    expect(issueStage(content, issue({ kind: 'AFTER_GOAL_DATE', itemType: 'STEP', rule: 'R-04' }))).toBe('WHEN');
    expect(issueStage(content, issue({ kind: 'GOAL_NO_DATE', itemType: 'GOAL', itemKey: 'g1', rule: 'R-04' }))).toBe('GOALS');
    expect(issueStage(content, issue({ kind: 'NO_STEPS', itemType: 'GOAL', itemKey: 'g2' }))).toBe('STEPS');
    expect(issueStage(content, issue({ kind: 'COMPLEX_NO_TASKS', itemType: 'STEP' }))).toBe('TASKS');
    expect(issueStage(content, issue({ kind: 'AI_UNCHANGED', itemType: null, itemKey: 't1' }))).toBe('TASKS');
    expect(issueStage(content, issue({ kind: 'TOO_MANY_GOALS', itemType: 'GOAL', itemKey: '' }))).toBe('GOALS');

    // V76: an issue about a gap opens that gap.
    content.goals[0].steps[1].gaps = [{ key: 'p1', kind: null, note: 'A laptop', couldStop: false }];
    const problems = planProblems(content, [
      issue({ kind: 'MISSING_DATE', itemType: 'STEP', itemKey: 's2', rule: 'R-04', level: 'MUST' }),
      issue({ kind: 'GAP_NO_KIND', itemType: 'STEP', itemKey: 's2', rule: 'R-06', level: 'SHOULD' }),
      issue({ kind: 'VAGUE_STEP', itemType: 'STEP', fromAi: true }),
    ]);
    // Errors first; the server's missing date is the device's own check, so it shows once, with its rule.
    expect(problems.map((problem) => `${problem.level} ${problem.stage} ${problem.target.itemKey}:${problem.target.field}`)).toEqual([
      'error WHEN s1:date', 'error WHEN t1:date', 'error WHEN s2:date', 'warning STEPS p1:gap',
    ]);
    expect(problems[2].issue?.rule).toBe('R-04');
    expect(problems[3].target.goalKey).toBe('g1');
    expect(fieldId('s2', 'gap')).toBe('pb-s2-gap');
  });

  it('hides problems of stages not reached yet, except on Check and add, and marks each stage (FR-53-02, FR-53-06)', () => {
    const content = draft();
    const problems = planProblems(content, []);
    expect(visibleProblems(problems, 3, 'STEPS')).toEqual([]);
    expect(visibleProblems(problems, 5, 'STEPS')).toHaveLength(3);
    expect(visibleProblems(problems, 0, 'REVIEW')).toHaveLength(3);

    const early = stageMarks(content, dream, [], visibleProblems(problems, 3, 'STEPS'));
    expect(early.DREAM).toEqual({ state: 'done', count: 0, nothingNeeded: undefined });
    expect(early.STEPS.state).toBe('todo'); // the second goal has no steps yet
    expect(early.TASKS.state).toBe('done');
    expect(early.WHEN.state).toBe('todo');
    // V57 (FR-57-01): Inner blockers is done once looked at, and marked Skipped when skipped.
    expect(early.INNER.state).toBe('todo');
    expect(stageMarks({ ...content, innerBlockers: 'READY' }, dream, [], []).INNER.state).toBe('done');
    expect(stageMarks({ ...content, innerBlockers: 'SKIPPED' }, dream, [], []).INNER.skipped).toBe(true);
    const late = stageMarks(content, dream, [], visibleProblems(problems, 5, 'WHEN'));
    expect(late.WHEN).toEqual({ state: 'fix', count: 3 });
    // A plan with no complex step needs nothing on Tasks.
    expect(stageMarks({ goals: [] }, dream, [], []).TASKS).toEqual({ state: 'done', count: 0, nothingNeeded: true });
  });

  it('approves suggestions as they are and leaves everything else alone (FR-53-08)', () => {
    const suggested = { ...stepFromSuggestion({ title: 'Ask a librarian', owner: 'Me' }, 7), key: 's3' };
    let content = addSteps(draft(), 'g1', [suggested]);
    expect(awaitsApproval(suggested)).toBe(true);
    content = approveItems(content, ['s3', 's1']);
    expect(content.goals[0].steps.find((step) => step.key === 's3')).toMatchObject({ approved: true, edited: false });
    expect(content.goals[0].steps[0].approved).toBeUndefined();
    expect(awaitsApproval(content.goals[0].steps[2])).toBe(false);
    // FR-53-09: a suggestion without an owner gets Me from the server; a named person stays for the user to choose.
    expect(stepFromSuggestion({ title: 'Ask', owner: null }).owner).toBe('');
    expect(stepFromSuggestion({ title: 'Ask' }).priority).toBe('MEDIUM');
  });

  it('suggests the missing dates inside each goal, after the step waited for, tasks inside their step (FR-53-14)', () => {
    const content = draft();
    expect(undatedItems(content).map((item) => item.key)).toEqual(['s1', 't1', 's2']);
    const { content: dated, filled } = suggestDates(content, dream.targetDate, '2027-01-01');
    expect(filled).toBe(3);
    const [first, second] = dated.goals[0].steps;
    expect(first.targetDate! <= '2027-03-31').toBe(true);
    expect(second.targetDate! >= first.targetDate!).toBe(true);
    expect(first.tasks[0].dueDate! <= first.targetDate!).toBe(true);
    expect(undatedItems(dated)).toEqual([]);
    // Dates already chosen are kept.
    expect(suggestDates(dated, null, '2027-01-01').filled).toBe(0);
  });

  it('sums up More details in one line (FR-53-11)', () => {
    const [first, second] = draft().goals[0].steps;
    expect(stepDetailsLine({ ...second, priority: 'HIGH', estimatedHours: 4 }, [first]))
      .toBe('High · 4 h · after Search literature');
    expect(stepDetailsLine(first, [])).toBe('');
    expect(nextGoalKey([], 'g1')).toBeNull();
  });
});

function StepsHarness({ initial }: { initial: PlanDraftContent }) {
  const [content, setContent] = useState(initial);
  const [goal, setGoal] = useState<string | null>(null);
  const change = (update: DraftUpdate) => setContent((current) => (typeof update === 'function' ? update(current) : update));
  return (
    <MemoryRouter>
      <StepsStage dream={dream} content={content} onChange={change} existingSteps={[]} token="t" language="en" aiReady={false}
        activeGoalKey={goal} onActiveGoal={setGoal} problems={planProblems(content, [])} />
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
  );
}

const current = () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}') as PlanDraftContent;

describe('Build my plan, V53 screens', () => {
  it('shows one goal at a time with a short step form, and what each step needs at its end (FR-53-10, FR-53-11, FR-76-05)', async () => {
    render(<StepsHarness initial={draft()} />);
    expect(screen.getByText('Goal 1 of 2 · 2 step(s)')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox', { name: 'Step' })).toHaveLength(2);
    expect(screen.queryByRole('combobox', { name: 'Priority' })).not.toBeInTheDocument();
    expect(screen.getByText('after Search literature')).toBeInTheDocument();

    const [, details] = screen.getAllByRole('button', { name: 'More details' });
    await userEvent.click(details);
    expect(details).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('combobox', { name: 'Priority' })).toBeInTheDocument();
    const questions = screen.getAllByRole('radiogroup', { name: 'Does this step have everything it needs?' });
    expect(questions).toHaveLength(2);
    await userEvent.click(within(questions[1]).getByRole('radio', { name: 'Yes' }));
    expect(current().goals[0].steps[1].needsAnswer).toBe('YES');

    await userEvent.click(screen.getByRole('button', { name: /^2\. Learn the tools/ }));
    expect(screen.getByText('Goal 2 of 2 · 0 step(s)')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Step' })).not.toBeInTheDocument();
  });

  it('opens Approve, Edit and Remove for a suggestion, and Approve asks for a missing owner first (FR-53-08)', async () => {
    const onApprove = vi.fn();
    const onRemove = vi.fn();
    render(
      <ReviewableItem itemKey="s9" title="Call the bank" fromAi summary="Owner: none" needs="owner" onApprove={onApprove} onRemove={onRemove}>
        <input id={fieldId('s9', 'owner')} aria-label="Owner" />
      </ReviewableItem>,
    );
    expect(screen.queryByRole('textbox', { name: 'Owner' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Approve Call the bank' }));
    expect(onApprove).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Owner' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled();
  });

  it('confirms Approve all and says how many were approved (FR-53-08, NFR-53-02)', async () => {
    const onApprove = vi.fn();
    render(<ApproveAll count={3} onApprove={onApprove} />);
    await userEvent.click(screen.getByRole('button', { name: 'Approve all (3)' }));
    expect(screen.getByText('Approve 3 suggestions as they are?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Approve all' }));
    expect(onApprove).toHaveBeenCalled();
    expect(screen.getByText('3 suggestions approved.')).toBeInTheDocument();
  });

  it('marks each goal in the switcher', () => {
    const goals = draft().goals;
    render(<GoalSwitcher goals={[{ goal: goals[0], count: 2, problems: 1, done: true }, { goal: goals[1], count: 0, problems: 0, done: false }]}
      activeKey="g2" onChoose={vi.fn()} countLabel="{count} step(s)" />);
    expect(screen.getByRole('button', { name: /Prepare a concept note · 1 to fix/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Learn the tools · To do/ })).toHaveAttribute('aria-current', 'step');
  });
});

function Guard({ unsafe }: { unsafe: boolean }) {
  const guard = useLeaveGuard(unsafe);
  return guard.asking ? (
    <div>
      <p>Asking</p>
      <button type="button" onClick={guard.stay}>Stay</button>
      <button type="button" onClick={guard.leave}>Leave</button>
    </div>
  ) : <p>Quiet</p>;
}

describe('Build my plan, V53 leaving safely (FR-53-17, AC-53-15)', () => {
  it('asks before Back while a save is pending, and lets Back through once it is safe', async () => {
    const before = window.history.length;
    const view = render(<Guard unsafe />);
    expect(window.history.length).toBe(before + 1);
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);

    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(await screen.findByText('Asking')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(screen.getByText('Quiet')).toBeInTheDocument();

    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    view.rerender(<Guard unsafe={false} />);
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(back).toHaveBeenCalled();
    expect(screen.getByText('Quiet')).toBeInTheDocument();
    back.mockRestore();
  });
});
