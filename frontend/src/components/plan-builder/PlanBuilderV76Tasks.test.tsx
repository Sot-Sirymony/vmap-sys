import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { suggestDraftStepTasks, suggestHelpersAndRisks, suggestTasks } from '../../api/aiPlanApi';
import { listHelpers } from '../../api/helperApi';
import { listPartners } from '../../api/partnerApi';
import type { DraftTask, Dream, PlanDraftContent, TaskItem, VisionStep } from '../../types/vision';
import { type DraftUpdate, emptyGoal, emptyStep, emptyTask } from './draftModel';
import { FocusContext, type FocusRequest } from './focus';
import { planProblems } from './problems';
import { TasksStage } from './TasksStage';
import { pinToday } from '../../test/pinnedDay';

vi.mock('../../api/aiPlanApi', () => ({
  suggestTasks: vi.fn(), suggestDraftStepTasks: vi.fn(), suggestHelpersAndRisks: vi.fn(), ratePlanAnswer: vi.fn(),
}));
vi.mock('../../api/partnerApi', () => ({ listPartners: vi.fn() }));
vi.mock('../../api/helperApi', () => ({ listHelpers: vi.fn() }));

const dream = { id: 5, title: 'Own a home', targetDate: '2027-12-31' } as Dream;
const savedStep = { id: 31, goalId: 3, title: 'Visit banks', owner: 'Me', complex: false, archived: false, sequenceNumber: 1, priority: 'HIGH' } as VisionStep;
const task = (patch: Partial<DraftTask> = {}): DraftTask => ({ ...emptyTask(), key: 't1', title: 'Call the bank', ...patch });
const draft = (...steps: object[]): PlanDraftContent => ({ goals: [{ ...emptyGoal(), key: 'g1', title: 'Save',
  steps: steps.map((patch, index) => ({ ...emptyStep(), key: `s${index + 1}`, title: `Step ${index + 1}`, ...patch })) }] });

function Harness({ initial, aiReady = false, steps = [], tasks = [], focus = null }: {
  initial: PlanDraftContent; aiReady?: boolean; steps?: VisionStep[]; tasks?: TaskItem[]; focus?: FocusRequest | null;
}) {
  const [content, setContent] = useState(initial);
  const [goal, setGoal] = useState<string | null>(null);
  const change = (update: DraftUpdate) => setContent((current) => (typeof update === 'function' ? update(current) : update));
  return (
    <MemoryRouter>
      <FocusContext.Provider value={focus}>
        <TasksStage dream={dream} content={content} onChange={change} existingSteps={steps} existingTasks={tasks} token="t" language="en"
          aiReady={aiReady} activeGoalKey={goal} onActiveGoal={setGoal} problems={planProblems(content, [])} />
      </FocusContext.Provider>
      <output data-testid="draft">{JSON.stringify(content)}</output>
    </MemoryRouter>
  );
}

const current = () => JSON.parse(screen.getByTestId('draft').textContent ?? '{}') as PlanDraftContent;
const step = (index = 0) => current().goals[0].steps[index];
const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));

pinToday('2026-12-30T09:00:00');

describe('Build my plan, V76 tasks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listPartners).mockResolvedValue({ content: [{ id: 11, name: 'Sokha Chan', role: 'Banker', status: 'ACTIVE' }] } as never);
    vi.mocked(listHelpers).mockResolvedValue({ content: [] } as never);
  });
  afterEach(() => vi.useRealTimers());

  it('breaks a simple saved step into tasks, with Undo until it has one (FR-76-17, AC-76-05)', async () => {
    const initial = { goals: [{ ...emptyGoal(), key: 'g1', title: 'Save', existingId: 3 }] };
    const planTasks = [{ id: 1, stepId: 31, title: 'Old task', owner: 'Dara', dueDate: '2027-01-02', status: 'COMPLETED', sortOrder: 0 }] as TaskItem[];
    render(<Harness initial={initial} steps={[savedStep]} tasks={planTasks} />);
    expect(screen.getByText('No step needs tasks yet. Any step can be broken into tasks.')).toBeInTheDocument();
    await click('Visit banks · Simple · Break into tasks');
    expect(step()).toMatchObject({ existingId: 31, makeComplex: true });
    await click(/^Already in your plan \(1\)/);
    expect(screen.getByText(/^Old task · Dara · .* · Completed$/)).toBeInTheDocument();
    expect(screen.getByText('No date yet · No estimate')).toBeInTheDocument();
  });

  it('takes the change back within ten seconds', async () => {
    render(<Harness initial={draft({}, {})} />);
    await click('Step 1 · Simple · Break into tasks');
    expect(step().complex).toBe(true);
    await click('Undo');
    expect(step().complex).toBe(false);
    expect(screen.getByText('No step needs tasks yet. Any step can be broken into tasks.')).toBeInTheDocument();
  });

  it('adds a task on Enter and keeps the cursor, and a pasted list line by line (FR-76-19)', async () => {
    render(<Harness initial={draft({ complex: true }, { complex: true })} />);
    const box = screen.getByRole('textbox', { name: 'One task per line' });
    await userEvent.type(box, 'Call the bank{Enter}');
    expect(step().tasks).toMatchObject([{ title: 'Call the bank', owner: 'Me', priority: 'MEDIUM' }]);
    // The step stays on screen although it no longer needs tasks.
    expect(screen.getByRole('button', { name: 'Step 1 · 1 task' })).toHaveAttribute('aria-current', 'step');
    expect(box).toHaveFocus();
    expect(box).toHaveValue('');
    await userEvent.paste(Array.from({ length: 22 }, (_, index) => `Line ${index}`).join('\n'));
    expect(step().tasks).toHaveLength(21);
    expect(screen.getByText(/^Added 20\. 2 more line/)).toBeInTheDocument();
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true });
    await click('Next step without tasks');
    expect(screen.getByRole('button', { name: 'Step 2 · Needs tasks' })).toHaveAttribute('aria-current', 'step');
  });

  it('changes owner, date, hours and priority from the chips (FR-76-20 to FR-76-23)', async () => {
    render(<Harness initial={draft({ complex: true, targetDate: '2027-05-01', estimatedHours: 1, tasks: [task({ dueDate: '2027-06-01' })] })} />);
    expect(screen.getByText(/^After this step's date/)).toBeInTheDocument();
    await click(/^Use .*2027$/);
    expect(step().tasks[0].dueDate).toBe('2027-05-01');

    await click('Owner: Me');
    await userEvent.click(await screen.findByRole('menuitem', { name: /Sokha Chan/ }));
    expect(step().tasks[0].owner).toBe('Sokha Chan');
    await userEvent.click(await screen.findByRole('button', { name: 'Owner: Sokha Chan' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Or type a name' }), 'Dara{Enter}');
    expect(step().tasks[0].owner).toBe('Dara');

    await userEvent.click(await screen.findByRole('button', { name: 'Estimated hours: No estimate' }));
    await userEvent.click(screen.getByRole('button', { name: 'Half day (4 h)' }));
    expect(step().tasks[0].estimatedHours).toBe(4);
    expect(screen.getByText('Tasks add up to 4 h · step estimated 1 h')).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Use 4 h for the step' }));
    expect(step().estimatedHours).toBe(4);
    await userEvent.click(await screen.findByRole('button', { name: 'Estimated hours: 4 h' }));
    await userEvent.click(screen.getByRole('button', { name: 'Other' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Hours' }), { target: { value: '6' } });
    expect(step().tasks[0].estimatedHours).toBe(6);
    await userEvent.click(screen.getByRole('button', { name: 'No estimate' }));
    expect(step().tasks[0].estimatedHours).toBeNull();

    await userEvent.click(await screen.findByRole('button', { name: 'Priority: Medium' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'High' }));
    expect(step().tasks[0].priority).toBe('HIGH');
    await userEvent.click(await screen.findByRole('button', { name: /^Due date: / }));
    fireEvent.change(screen.getByLabelText('Due date', { selector: 'input' }), { target: { value: '2027-04-01' } });
    expect(step().tasks[0].dueDate).toBe('2027-04-01');
    await userEvent.click(screen.getByRole('button', { name: 'No date' }));
    expect(step().tasks[0].dueDate).toBeNull();
  });

  it('splits a task that may be two, or keeps it as one; removes with Undo (FR-76-20, FR-76-24)', async () => {
    render(<Harness initial={draft({ complex: true, tasks: [task({ title: 'Call the bank and book a visit', status: 'IN_PROGRESS' }), task({ key: 't2', title: 'Read', estimatedHours: 6 })] })} />);
    expect(screen.getByText(/^Status: In progress$/i)).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: "It's one task" })[1]);
    expect(step().tasks[1].oneTask).toBe(true);
    await click('Split Call the bank and book a visit');
    expect(step().tasks.map((item) => item.title)).toEqual(['Call the bank', 'Book a visit', 'Read']);
    await userEvent.type(screen.getByRole('textbox', { name: /^Task 1/ }), '!');
    expect(step().tasks[0].status).toBe('NOT_STARTED');
    await click('More for Read');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
    expect(step().tasks).toHaveLength(2);
    expect(screen.getByText('Removed "Read".')).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(step().tasks.map((item) => item.title)).toEqual(['Call the bank!', 'Book a visit', 'Read']);
  });

  it('asks who does a suggested task before it is approved, and shows why (FR-76-21, FR-76-26)', async () => {
    render(<Harness initial={draft({ complex: true, tasks: [task({ owner: '', confirmOwner: true, requestId: 4, edited: false, reason: 'Banks answer slowly' })] })} />);
    expect(screen.getByText('Why this task: Banks answer slowly')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Owner: Confirm owner' })).toBeInTheDocument();
    await click('Approve Call the bank');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Me' }));
    expect(step().tasks[0]).toMatchObject({ owner: 'Me', confirmOwner: false, edited: true });
  });

  it('asks for tasks one step at a time, and stops with the message at the limit (FR-76-26, AC-76-07)', async () => {
    let answer: (value: unknown) => void = () => undefined;
    vi.mocked(suggestDraftStepTasks).mockImplementationOnce(() => new Promise((resolve) => { answer = resolve as never; }))
      .mockRejectedValueOnce(new Error('AI is busy'));
    render(<Harness aiReady initial={draft({ complex: true }, { complex: true }, { complex: true })} />);
    await click('Suggest tasks for 3 steps without tasks · uses up to 3 requests');
    expect(screen.getByText('1 of 3 steps')).toBeInTheDocument();
    await act(async () => answer({ requestId: 1, tasks: [{ title: 'Ask', owner: 'Me', priority: 'LOW' }] }));
    expect(await screen.findByText('AI could not answer. Nothing in your plan changed.')).toBeInTheDocument();
    expect(suggestDraftStepTasks).toHaveBeenCalledTimes(2);
    expect(current().goals[0].steps.map((item) => item.tasks.length)).toEqual([1, 0, 0]);
  });

  it('does not add an answer that arrives after Cancel', async () => {
    let answer: (value: unknown) => void = () => undefined;
    vi.mocked(suggestDraftStepTasks).mockImplementation(() => new Promise((resolve) => { answer = resolve as never; }));
    render(<Harness aiReady initial={draft({ complex: true }, { complex: true })} />);
    await click('Suggest tasks for 2 steps without tasks · uses up to 2 requests');
    await click('Cancel');
    await act(async () => answer({ requestId: 1, tasks: [{ title: 'Late', owner: 'Me', priority: 'LOW' }] }));
    expect(current().goals[0].steps.flatMap((item) => item.tasks)).toEqual([]);
    expect(suggestDraftStepTasks).toHaveBeenCalledTimes(1);
  });

  it('asks whether the tasks finish the step, for a saved step too (FR-76-27)', async () => {
    vi.mocked(suggestTasks).mockResolvedValue({ tasks: [], requestId: 3 });
    render(<Harness aiReady steps={[{ ...savedStep, complex: true }]} tasks={[{ id: 1, stepId: 31, title: 'Old', owner: 'Me', status: 'NOT_STARTED' }] as TaskItem[]}
      initial={{ goals: [{ ...emptyGoal(), key: 'g1', title: 'Save', existingId: 3 }] }} />);
    const question = screen.getByRole('radiogroup', { name: "When these tasks are done, is 'Visit banks' done?" });
    await userEvent.click(within(question).getByRole('radio', { name: 'Not yet' }));
    expect(step().coverAnswer).toBe('NOT_YET');
    await click('Add a task');
    expect(screen.getByRole('textbox', { name: 'One task per line' })).toHaveFocus();
    await click('Suggest a task for this');
    expect(suggestTasks).toHaveBeenCalledWith('t', 31, 'en', { answers: [expect.objectContaining({ answer: 'Visit banks' })] });
  });

  it('says what keeps a task from starting, finds help for it, and opens it on Show me (FR-76-25)', async () => {
    vi.mocked(suggestHelpersAndRisks).mockResolvedValue({ helpers: [{ role: 'Bank adviser', supportType: 'FINANCIAL', matches: [] }], risks: [], resources: [], requestId: 9 });
    const focus: FocusRequest = { seq: 1, target: { stage: 'TASKS', goalKey: 'g1', itemKey: 't2', field: 'gap' } };
    render(<Harness aiReady focus={focus} initial={draft({ complex: true }, { complex: true,
      tasks: [task({ key: 't2', gap: { key: 'p1', kind: 'MONEY', note: 'The fee', couldStop: false, helpers: [] } })] })} />);
    const sheet = await screen.findByRole('dialog', { name: 'What keeps "Call the bank" from starting?' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'Suggest helpers' }));
    await userEvent.click(await within(sheet).findByRole('button', { name: 'Use Bank adviser for this gap' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save gap' }));
    expect(step(1).tasks[0].gap).toMatchObject({ helpers: [{ name: 'Bank adviser' }] });
    expect(vi.mocked(suggestHelpersAndRisks).mock.calls[0][3].items[1]).toMatchObject({ title: 'Call the bank', resources: 'Money: The fee' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText(/^Can't start yet · Missing: Money · slows it · 1 helper · The fee$/)).toBeInTheDocument();
    await click('More for Call the bank');
    await userEvent.click(screen.getByRole('menuitem', { name: 'It can start now' }));
    expect(step(1).tasks[0].gap).toBeNull();
  });

  it('moves, merges and keeps tasks from the menu, and approves a set', async () => {
    const ai = { requestId: 4, edited: false };
    render(<Harness initial={draft({ complex: true, tasks: [task(ai), task({ key: 't2', title: 'Read', ...ai }), task({ key: 't3', title: 'Write' })] })} />);
    await click('Approve all (2)');
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Approve all' }));
    expect(step().tasks.map((item) => !!item.approved)).toEqual([true, true, false]);
    await userEvent.click(await screen.findByRole('button', { name: 'More for Read' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move up' }));
    expect(step().tasks.map((item) => item.key)).toEqual(['t2', 't1', 't3']);
    await click('More for Read');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Keep when refining' }));
    expect(step().tasks[0]).toMatchObject({ locked: true, edited: false });
    await click('More for Call the bank');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Merge with the next one' }));
    expect(step().tasks.map((item) => item.title)).toEqual(['Read', 'Call the bank and Write']);
  });

  it('says to add steps first when there are none', () => {
    render(<Harness initial={{ goals: [{ ...emptyGoal(), key: 'g1', title: 'Save' }] }} />);
    expect(screen.getByText('Add steps first, then break them into tasks here.')).toBeInTheDocument();
  });
});
