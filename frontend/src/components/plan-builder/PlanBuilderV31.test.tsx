import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkPlanDraft } from '../../api/aiPlanApi';
import type { DraftIssue, Dream, PlanDraftContent } from '../../types/vision';
import { GoalsStage } from './GoalsStage';
import { ReviewStage } from './ReviewStage';
import { StepsStage } from './StepsStage';
import { TasksStage } from './TasksStage';
import {
  type DraftUpdate, addSteps, addTask, applyIssueFix, emptyGoal, emptyStep, emptyTask, goalFromSuggestion, updateGoal,
} from './draftModel';
import { planProblems } from './problems';
import { useRuleCheck } from './useRuleCheck';

vi.mock('../../api/aiPlanApi', () => ({
  checkPlanDraft: vi.fn(), fixPlanDraft: vi.fn(), savePlanCapacity: vi.fn(), ratePlanAnswer: vi.fn(),
  suggestGoals: vi.fn(), suggestSteps: vi.fn(), suggestDraftGoalSteps: vi.fn(), suggestTasks: vi.fn(), suggestDraftStepTasks: vi.fn(),
}));

const dream = { id: 5, title: 'Become a researcher', archived: false } as Dream;

function draft(): PlanDraftContent {
  const goal = { ...emptyGoal(), key: 'g1', title: 'Prepare a concept note', successCriteria: 'Mentor accepts it', targetDate: '2027-05-31' };
  const step = { ...emptyStep(), key: 's1', title: 'Search literature', targetDate: '2027-04-20' };
  return addSteps({ goals: [goal] }, 'g1', [step]);
}

function Harness({ initial, stage, onAdd = vi.fn() }: {
  initial: PlanDraftContent;
  stage: 'goals' | 'steps' | 'tasks' | 'review';
  onAdd?: (accepted: string[]) => void;
}) {
  const [content, setContent] = useState(initial);
  const change = (update: DraftUpdate) => setContent((current) => (typeof update === 'function' ? update(current) : update));
  return (
    <MemoryRouter>
      {stage === 'goals' && <GoalsStage dream={dream} content={content} onChange={change} token="t" language="en" aiReady={false} />}
      {stage === 'steps' && (
        <StepsStage dream={dream} content={content} onChange={change} existingSteps={[]} token="t" language="en" aiReady={false}
          activeGoalKey={null} onActiveGoal={vi.fn()} problems={[]} />
      )}
      {stage === 'tasks' && (
        <TasksStage dream={dream} content={content} onChange={change} existingSteps={[]} existingTasks={[]} token="t" language="en" aiReady={false}
          activeGoalKey={null} onActiveGoal={vi.fn()} problems={[]} />
      )}
      {stage === 'review' && <Review content={content} change={change} onAdd={onAdd} />}
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
  );
}

/** Check and add as the page runs it: one rule check, and the problems from it. */
function Review({ content, change, onAdd }: { content: PlanDraftContent; change: (update: DraftUpdate) => void; onAdd: (accepted: string[]) => void }) {
  const check = useRuleCheck({ content, dreamId: 5, token: 't', language: 'en', saveDraft: saveDraft });
  return (
    <ReviewStage content={content} onChange={change} existingSteps={[]} busy={false} onShowMe={vi.fn()} onAdd={onAdd}
      dreamId={5} token="t" language="en" aiReady={false} saveDraft={saveDraft} check={check} problems={planProblems(content, check.issues)} />
  );
}
const saveDraft = () => Promise.resolve();

const current = () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}') as PlanDraftContent;

const issue = (patch: Partial<DraftIssue>): DraftIssue => ({ kind: 'X', itemKey: 's1', problem: 'Problem', fromAi: false, ...patch });

describe('Build my plan, V31 accuracy check', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('applies the new one-click fixes and does not count approving as an edit (R-03, R-04, R-07)', () => {
    let content = addGoals(draft());
    content = applyIssueFix(content, issue({ itemKey: 'g2', fixAction: 'APPROVE' }));
    expect(content.goals[1]).toMatchObject({ approved: true, edited: false });
    content = applyIssueFix(content, issue({ itemKey: 'g2', fixAction: 'SET_DATE', fixValue: '2027-06-30' }));
    expect(content.goals[1].targetDate).toBe('2027-06-30');
    content = addTask(content, 'g1', 's1', { ...emptyTask(), key: 't1', title: 'Search PubMed', priority: undefined as never });
    content = applyIssueFix(content, issue({ itemKey: 't1', fixAction: 'SET_PRIORITY', fixValue: 'MEDIUM' }));
    expect(content.goals[0].steps[0].tasks[0].priority).toBe('MEDIUM');
    expect(emptyGoal().approved).toBe(true);

    function addGoals(base: PlanDraftContent) {
      const suggested = { ...goalFromSuggestion({ title: 'Use two AI tools', priority: 'HIGH', moonshot: false }, 9), key: 'g2' };
      return { ...base, goals: [...base.goals, suggested] };
    }
  });

  it('asks the participant to approve each AI goal, with Approve, Edit and Remove (DC-FR-26, FR-53-08)', async () => {
    const suggested = { ...goalFromSuggestion({ title: 'Use two AI tools', priority: 'HIGH', moonshot: false }, 9), key: 'g2' };
    render(<Harness initial={{ goals: [suggested] }} stage="goals" />);
    expect(current().goals[0].approved).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: 'Approve Use two AI tools' }));
    expect(current().goals[0]).toMatchObject({ approved: true, edited: false });
    // Approved goals fold to one line with Edit; Edit opens the form.
    expect(screen.getByText('Approved')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit Use two AI tools' }));
    expect(screen.getByRole('textbox', { name: "How you'll know it's done" })).toBeInTheDocument();
  });

  it('asks for a reason when a task is set to Blocked (DC-FR-38)', async () => {
    const initial = addTask(updateGoal(draft(), 'g1', {}), 'g1', 's1', { ...emptyTask(), key: 't1', title: 'Search PubMed' });
    const complex = { ...initial, goals: initial.goals.map((goal) => ({ ...goal, steps: goal.steps.map((step) => ({ ...step, complex: true })) })) };
    render(<Harness initial={complex} stage="tasks" />);
    expect(current().goals[0].steps[0].tasks[0].status).toBe('NOT_STARTED');
    expect(screen.queryByRole('textbox', { name: 'What is in the way?' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('combobox', { name: 'Status' }));
    await userEvent.click(screen.getByRole('option', { name: 'Blocked' }));
    expect(current().goals[0].steps[0].tasks[0].status).toBe('BLOCKED');
    expect(screen.getByText('A blocked task needs a reason.')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'What is in the way?' }), 'No library card');
    expect(current().goals[0].steps[0].tasks[0].blockerReason).toBe('No library card');
  });

  it('shows the kind of gap and the helper the fixed map suggests (DC-FR-31, D-31-8)', async () => {
    render(<Harness initial={draft()} stage="steps" />);
    // V53 (FR-53-11): resources and the kind of gap are under More details.
    expect(screen.queryByRole('textbox', { name: 'Resources and people' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More details' }));
    expect(screen.queryByRole('combobox', { name: 'Kind of gap' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Resources and people' }), 'How to write a methodology');
    await userEvent.click(screen.getByRole('combobox', { name: 'Kind of gap' }));
    await userEvent.click(screen.getByRole('option', { name: 'Knowledge' }));
    expect(current().goals[0].steps[0].gapKind).toBe('KNOWLEDGE');
    expect(screen.getByText('Who usually helps: Mentor / Expert / Book / Course')).toBeInTheDocument();
  });

  it('blocks adding on a Must fix and needs each Worth a look item accepted (DC-FR-52, DC-FR-53, FR-53-16)', async () => {
    vi.mocked(checkPlanDraft).mockResolvedValue({ aiChecked: false, issues: [
      issue({ kind: 'GAP_NO_HELPER', itemTitle: 'Search literature', problem: 'This step is missing knowledge and has no helper yet.',
        rule: 'R-06', level: 'SHOULD', fixAction: 'GO_TO_HELPERS' }),
      issue({ kind: 'AFTER_GOAL_DATE', itemTitle: 'Search literature', problem: 'This step is due after its goal.', rule: 'R-04',
        level: 'MUST', fixAction: 'SET_DATE', fixValue: '2027-04-10' }),
      issue({ kind: 'MISSING_RESOURCE', problem: 'This step does not say what it needs.', rule: 'R-06', level: 'INFO' }),
    ] });
    const onAdd = vi.fn();
    render(<Harness initial={draft()} stage="review" onAdd={onAdd} />);

    expect(await screen.findByText('Must fix (1)', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(checkPlanDraft).toHaveBeenCalledWith('t', 5, 'en', true);
    expect(screen.getByText('Ready to add: 1 goal(s), 1 step(s), 0 task(s)')).toBeInTheDocument();
    const add = screen.getByRole('button', { name: 'Add plan' });
    expect(add).toBeDisabled();
    expect(screen.getByText('Worth a look (1)')).toBeInTheDocument();
    // The rule number and name stay in a details line; advice is folded.
    expect(screen.getByText('When · R-04 · Dates fit together')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Advice (1)' })).toHaveAttribute('aria-expanded', 'false');

    // The Must fix is fixed on the server's next run; the Worth a look item still needs accepting.
    vi.mocked(checkPlanDraft).mockResolvedValue({ aiChecked: false, issues: [
      issue({ kind: 'GAP_NO_HELPER', itemTitle: 'Search literature', problem: 'This step is missing knowledge and has no helper yet.',
        rule: 'R-06', level: 'SHOULD' }),
    ] });
    await userEvent.click(screen.getByRole('button', { name: /^Use / }));
    await vi.waitFor(() => expect(screen.getByText('Must fix (0)')).toBeInTheDocument(), { timeout: 3000 });
    expect(add).toBeDisabled();
    const row = screen.getByText(/R-06 · Gaps point to the right kind of helper/).closest('li') as HTMLElement;
    await userEvent.click(within(row).getByRole('button', { name: 'Accept' }));
    expect(add).toBeEnabled();
    await userEvent.click(add);
    expect(onAdd).toHaveBeenCalledWith(['R-06']);
  });
});
