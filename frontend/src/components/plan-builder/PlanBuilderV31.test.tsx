import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { checkPlanDraft } from '../../api/aiPlanApi';
import type { AcceptedItem, DraftIssue, Dream, PlanDraftContent } from '../../types/vision';
import { GoalsStage } from './GoalsStage';
import { TestReview } from '../../test/planReview';
import { StepsStage } from './StepsStage';
import { TasksStage } from './TasksStage';
import {
  type DraftUpdate, addSteps, addTask, applyIssueFix, emptyGoal, emptyStep, emptyTask, goalFromSuggestion, updateGoal,
} from './draftModel';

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
  onAdd?: (accepted: AcceptedItem[]) => void;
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
      {stage === 'review' && <TestReview content={content} change={change} onAdd={onAdd} saveDraft={saveDraft} dream={dream} />}
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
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

  it("asks what is missing when a task can't start yet (DC-FR-38, FR-76-25)", async () => {
    const initial = addTask(updateGoal(draft(), 'g1', {}), 'g1', 's1', { ...emptyTask(), key: 't1', title: 'Search PubMed' });
    const complex = { ...initial, goals: initial.goals.map((goal) => ({ ...goal, steps: goal.steps.map((step) => ({ ...step, complex: true })) })) };
    render(<Harness initial={complex} stage="tasks" />);
    expect(current().goals[0].steps[0].tasks[0].status).toBe('NOT_STARTED');

    // V76 (FR-76-20, FR-76-25): no status field; a task that can't start yet says what is missing.
    expect(screen.queryByRole('combobox', { name: 'Status' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More for Search PubMed' }));
    await userEvent.click(screen.getByRole('menuitem', { name: "Can't start yet" }));
    const sheet = await screen.findByRole('dialog', { name: 'What keeps "Search PubMed" from starting?' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save gap' }));
    expect(within(sheet).getByText('Say what exactly is missing.')).toBeInTheDocument();
    await userEvent.type(within(sheet).getByRole('textbox', { name: 'What exactly?' }), 'No library card');
    await userEvent.click(within(sheet).getByRole('combobox', { name: 'What kind of thing is missing?' }));
    await userEvent.click(screen.getAllByRole('option')[0]);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save gap' }));
    expect(current().goals[0].steps[0].tasks[0].gap).toMatchObject({ note: 'No library card' });
  });

  it('waits for Needs fixing and for each Your call item, by place, and sends what was kept (FR-76-45, FR-76-49, FR-76-50)', async () => {
    const noKind = issue({ kind: 'GAP_NO_KIND', itemType: 'STEP', itemTitle: 'Search literature', problem: 'A gap has no kind.', rule: 'R-06', level: 'SHOULD' });
    vi.mocked(checkPlanDraft).mockResolvedValue({ aiChecked: false, issues: [
      noKind,
      issue({ kind: 'AFTER_GOAL_DATE', itemTitle: 'Search literature', problem: 'This step is due after its goal.', rule: 'R-04',
        level: 'MUST', fixAction: 'SET_DATE', fixValue: '2027-04-10' }),
      issue({ kind: 'GAP_NO_HELPER', itemType: 'STEP', problem: 'No helper yet.', rule: 'R-06', level: 'INFO' }),
    ] });
    const onAdd = vi.fn();
    render(<Harness initial={draft()} stage="review" onAdd={onAdd} />);

    const add = screen.getByRole('button', { name: 'Add plan' });
    expect(add).toBeDisabled();
    expect(await screen.findByText('Needs fixing (1)', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(checkPlanDraft).toHaveBeenCalledWith('t', 5, 'en', true);
    expect(screen.getByText('Your call (1)')).toBeInTheDocument();
    expect(screen.getAllByText('Prepare a concept note › Search literature')).toHaveLength(2);
    // The reason is a link to the items.
    await userEvent.click(screen.getByRole('button', { name: '1 item needs fixing' }));
    expect(screen.getByText('Needs fixing (1)')).toHaveFocus();
    // The rule number and name stay in Details; ideas are folded, with their own action.
    expect(screen.queryByText(/R-04/)).not.toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Details' })[0]);
    expect(screen.getByText('When · R-04 · Dates fit together')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ideas (1)' }));
    expect(screen.getByRole('button', { name: /^Add a helper/ })).toBeInTheDocument();

    vi.mocked(checkPlanDraft).mockResolvedValue({ aiChecked: false, issues: [noKind] });
    await userEvent.click(screen.getByRole('button', { name: /^Use / }));
    await vi.waitFor(() => expect(screen.getByRole('button', { name: '1 item needs your call' })).toBeInTheDocument(), { timeout: 3000 });
    expect(add).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /^Keep as is/ }));
    expect(add).toBeEnabled();
    await userEvent.click(add);
    expect(onAdd).toHaveBeenCalledWith([{ rule: 'R-06', kind: 'GAP_NO_KIND', itemKey: 's1' }]);
  });

  it('shows what will be created and changed, and says when nothing needs a look (FR-76-43 to FR-76-45)', async () => {
    const none = { goals: [], steps: [], tasks: [], obstacles: [], helpers: [], contacts: [], links: [] };
    vi.mocked(checkPlanDraft).mockResolvedValue({ aiChecked: false, issues: [], preview: {
      creates: { ...none, goals: ['Prepare a concept note'], steps: ['Search literature', 'Write'], contacts: ['Dr. Lee'] },
      changes: [{ kind: 'STEP_COMPLEX', itemKey: 's1', title: 'Old step' }, { kind: 'REVIEWS' }],
    } });
    render(<Harness initial={draft()} stage="review" />);
    const steps = await screen.findByRole('button', { name: '2 steps' }, { timeout: 3000 });
    expect(screen.getByRole('button', { name: '1 goal' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /task/ })).not.toBeInTheDocument();
    await userEvent.click(steps);
    expect(screen.getByText('Write')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Step "Old step" becomes complex' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: "The reviews you chose replace this dream's current ones" })).toBeInTheDocument();
    expect(screen.getByText('Everything checks out.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'See the checks' }));
    expect(screen.getByText('Dates fit together (R-04)')).toBeInTheDocument();
    // V113 (FR-113-13): the page says why there is no AI, once; the review says nothing of its own.
    expect(screen.queryByText(/AI review is off/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add plan' })).toBeEnabled();
  });

  it('offers Try again after a failed check, and marks what a refused add found (FR-76-48, FR-76-49)', async () => {
    vi.mocked(checkPlanDraft).mockRejectedValueOnce(new Error('Down')).mockResolvedValueOnce({ aiChecked: false, issues: [] });
    render(<Harness initial={draft()} stage="review" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }, { timeout: 3000 }));
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Add plan' })).toBeEnabled(), { timeout: 3000 });

    vi.mocked(checkPlanDraft).mockResolvedValue({ aiChecked: false, issues: [
      issue({ kind: 'STEP_IN_PAST', itemType: 'STEP', itemTitle: 'Search literature', problem: 'This date has passed.', rule: 'R-04', level: 'MUST' })] });
    await userEvent.click(screen.getByRole('button', { name: 'Refuse the add' }));
    expect(screen.getAllByText('Checking…').length).toBeGreaterThan(0);
    expect(await screen.findByText('Something changed since your last check.', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText('New')).toBeInTheDocument();
  });
});
