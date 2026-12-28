import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as archiveApi from '../../api/archiveApi';
import { mockArchiveApi } from '../../test/archive';
import { expectErrorInDialog } from '../../test/dialogErrors';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { currentLocation, renderPage } from '../../test/render';
import type { Dream, Goal, TaskItem, VisionStep } from '../../types/vision';
import { DECISION_CHECKLIST_QUESTIONS } from '../../utils/enumLabels';
import { VisionMapTree } from './VisionMapTree';

vi.mock('../../api/archiveApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/obstacleApi', () => ({ listObstacles: vi.fn().mockResolvedValue([]) }));
// BRD 47 (FR-47-12): Edit opens the record detail drawer; RecordDetail has its own tests.
vi.mock('../record-detail/RecordDetail', () => ({
  RecordDetail: ({ kind, id, onClose }: { kind: string; id: number; onClose?: () => void }) => (
    <div>
      <p>{`Detail of ${kind} ${id}`}</p>
      <button type="button" onClick={onClose}>Close</button>
    </div>
  ),
}));

const ME = { id: 1, fullName: 'Sok Dara', email: 'dara@example.com', role: 'USER' };
const dream = aDream({ id: 1, title: 'Become a researcher', status: 'ACTIVE', priority: 'HIGH', whyImportant: 'Help my community', successDefinition: 'One study' });
const conceptNote = aGoal({ id: 10, dreamId: 1, title: 'Prepare one concept note', sortOrder: 0, progressPercent: 50 });
const tools = aGoal({ id: 11, dreamId: 1, title: 'Learn AI research tools', sortOrder: 1, priority: 'LOW' });
const literature = aStep({ id: 20, goalId: 10, title: 'Search literature', sequenceNumber: 1 });
const rationale = aStep({ id: 21, goalId: 10, title: 'Write rationale', sequenceNumber: 2, complex: true });
const pubmed = aTask({ id: 30, stepId: 20, title: 'Search PubMed', sortOrder: 0 });
const scholar = aTask({ id: 31, stepId: 20, title: 'Search Google Scholar', status: 'COMPLETED', progressPercent: 100, sortOrder: 1 });

function renderTree(options: { dream?: Dream; goals?: Goal[]; steps?: VisionStep[]; tasks?: TaskItem[]; priorityFilter?: string; statusFilter?: string } = {}) {
  const onDataChange = vi.fn().mockResolvedValue(undefined);
  const view = renderPage(
    <VisionMapTree
      dream={options.dream ?? dream}
      visionAreaName="Career"
      goals={options.goals ?? [conceptNote, tools]}
      steps={options.steps ?? [literature, rationale]}
      tasks={options.tasks ?? [pubmed, scholar]}
      token="token"
      onDataChange={onDataChange}
      priorityFilter={options.priorityFilter}
      statusFilter={options.statusFilter}
    />,
    { auth: { user: ME } },
  );
  return { ...view, onDataChange };
}

/**
 * Waits out the tree's deliberate focus moves: a dialog focuses its title
 * 100 ms after opening (FR-22.3), and a saved rename returns focus to its
 * row after 50 ms. A person never acts inside that time; a test can.
 */
const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

const item = (title: string) => screen.getByText(title, { selector: '.map-title' }).closest('[role="treeitem"]') as HTMLElement;
const menu = async (title: string, label: string) => userEvent.click(within(item(title)).getByRole('button', { name: label }));
/** FR-47-09: add rows open on demand, from the "+ Add …" link at the end of a parent's children. */
const openAdd = async (kind: 'goal' | 'step' | 'task', parent: string) => userEvent.click(screen.getByRole('button', { name: `Add ${kind} to ${parent}` }));
/** FR-47-08: tick boxes show in Select mode. */
const selectMode = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'View' }));
  await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Select' }));
};

describe('VisionMapTree: working the plan in the tree (CLAUDE.md page 4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    localStorage.clear();
    for (const module of [dreamApi, goalApi, stepApi, taskApi]) {
      for (const value of Object.values(module)) {
        if (vi.isMockFunction(value)) value.mockResolvedValue(undefined);
      }
    }
    vi.mocked(goalApi.getGoalArchiveImpact).mockResolvedValue({ steps: 2, tasks: 2 } as never);
    vi.mocked(stepApi.getStepArchiveImpact).mockResolvedValue({ tasks: 2 } as never);
    vi.mocked(dreamApi.getDreamArchiveImpact).mockResolvedValue({ goals: 2, steps: 2, tasks: 2 } as never);
  });

  it('shows dream, goals, steps and tasks with progress, and coaching where the plan stops', () => {
    renderTree();
    for (const title of ['Become a researcher', 'Prepare one concept note', 'Learn AI research tools', 'Search literature', 'Write rationale', 'Search PubMed']) {
      expect(item(title)).toBeInTheDocument();
    }
    expect(within(item('Prepare one concept note')).getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('This step is marked complex — break it into tasks so each piece is small enough to do.')).toBeInTheDocument();
    expect(screen.getByText('No steps yet — what has to happen, in order, to reach this goal?')).toBeInTheDocument();
  });

  it('prompts a dream with no goals to break into goals, and adds the first goal', async () => {
    const { onDataChange } = renderTree({ goals: [], steps: [], tasks: [] });
    expect(screen.getByText('Start by breaking this dream into goals — the major results that, together, make it real.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'New goal title' })).not.toBeInTheDocument();
    await openAdd('goal', 'Become a researcher');
    expect(screen.getByRole('textbox', { name: 'New goal title' })).toHaveFocus();
    await userEvent.type(screen.getByRole('textbox', { name: 'New goal title' }), 'Prepare one concept note');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(goalApi.createGoal).toHaveBeenCalledWith('token', expect.objectContaining({ dreamId: 1, title: 'Prepare one concept note' }), expect.any(String));
    expect(onDataChange).toHaveBeenCalled();
  });

  it('adds a step under a goal with owner and date, continuing its order', async () => {
    renderTree();
    await openAdd('step', 'Prepare one concept note');
    const stepTitle = screen.getByRole('textbox', { name: 'New step title' });
    await userEvent.type(stepTitle, 'Define the research gap');
    const stepDate = screen.getByLabelText(/^Step target date/);
    await userEvent.type(stepDate, '2027-04-01');
    expect(screen.getByRole('textbox', { name: 'Step owner' })).toHaveValue('Sok Dara');
    await userEvent.click(within(stepTitle.closest('form') as HTMLElement).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(stepApi.createStep).toHaveBeenCalledWith('token', expect.objectContaining({
      goalId: 10, title: 'Define the research gap', owner: 'Sok Dara', targetDate: '2027-04-01', sequenceNumber: 3,
    }), expect.any(String)));
  });

  it('lets a step added in the tree leave the date empty, due with its goal', async () => {
    renderTree();
    await openAdd('step', 'Prepare one concept note');
    const stepTitle = screen.getByRole('textbox', { name: 'New step title' });
    await userEvent.type(stepTitle, 'Define the research gap');
    expect(screen.getByLabelText('Step target date (optional)')).toHaveValue('');
    expect(screen.getByText(/No date chosen: due with the goal on/)).toBeInTheDocument();
    await userEvent.click(within(stepTitle.closest('form') as HTMLElement).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(stepApi.createStep).toHaveBeenCalledWith('token', expect.objectContaining({
      goalId: 10, title: 'Define the research gap', targetDate: '2027-06-30',
    }), expect.any(String)));
  });

  it('uses the dream\'s date when the goal has none, and adds an undated step when neither has one', async () => {
    const first = renderTree({ goals: [{ ...conceptNote, targetDate: undefined }, tools] });
    await openAdd('step', 'Prepare one concept note');
    const stepTitle = screen.getByRole('textbox', { name: 'New step title' });
    await userEvent.type(stepTitle, 'Define the research gap');
    expect(screen.getByText(/No date chosen: due with the dream on/)).toBeInTheDocument();
    await userEvent.click(within(stepTitle.closest('form') as HTMLElement).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(stepApi.createStep).toHaveBeenCalledWith('token', expect.objectContaining({ targetDate: '2028-06-30' }), expect.any(String)));
    first.unmount();

    renderTree({ dream: { ...dream, targetDate: undefined }, goals: [{ ...conceptNote, targetDate: undefined }, tools] });
    await openAdd('step', 'Prepare one concept note');
    const noDateTitle = screen.getByRole('textbox', { name: 'New step title' });
    await userEvent.type(noDateTitle, 'Define the research gap');
    expect(screen.getByText('No date chosen: you can add one later.')).toBeInTheDocument();
    const add = within(noDateTitle.closest('form') as HTMLElement).getByRole('button', { name: 'Add' });
    expect(add).toBeEnabled();
    vi.mocked(stepApi.createStep).mockClear();
    await userEvent.click(add);
    await waitFor(() => expect(stepApi.createStep).toHaveBeenCalledWith('token', expect.objectContaining({
      title: 'Define the research gap', targetDate: undefined,
    }), expect.any(String)));
  });

  it('adds a task under a step with owner and due date (BR-5)', async () => {
    renderTree();
    await openAdd('task', 'Search literature');
    const taskTitle = screen.getByRole('textbox', { name: 'New task title' });
    const form = within(taskTitle.closest('form') as HTMLElement);
    await userEvent.type(taskTitle, 'Save 15 articles');
    await userEvent.type(form.getByLabelText(/^Due date/), '2027-02-01');
    await userEvent.click(form.getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({
      stepId: 20, title: 'Save 15 articles', owner: 'Sok Dara', dueDate: '2027-02-01',
    }), expect.any(String)));
  });

  it('lets a task added in the tree leave the date empty, due with its step', async () => {
    renderTree({ steps: [{ ...literature, targetDate: '2027-03-15' }, rationale] });
    await openAdd('task', 'Search literature');
    const taskTitle = screen.getByRole('textbox', { name: 'New task title' });
    const form = within(taskTitle.closest('form') as HTMLElement);
    await userEvent.type(taskTitle, 'Save 15 articles');
    expect(form.getByLabelText('Due date (optional)')).toHaveValue('');
    expect(screen.getByText(/No date chosen: due with the step on/)).toBeInTheDocument();
    await userEvent.click(form.getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({
      stepId: 20, title: 'Save 15 articles', dueDate: '2027-03-15',
    }), expect.any(String)));
  });

  it('keeps Add task available and asks for a date only when the step, goal and dream have none (V38.17)', async () => {
    renderTree({ dream: { ...dream, targetDate: undefined }, goals: [{ ...conceptNote, targetDate: undefined }, tools],
      steps: [{ ...literature, targetDate: undefined }, rationale] });
    await openAdd('task', 'Search literature');
    const taskTitle = screen.getByRole('textbox', { name: 'New task title' });
    const form = within(taskTitle.closest('form') as HTMLElement);
    expect(form.getByRole('button', { name: 'Add task' })).toBeEnabled();
    await userEvent.click(form.getByRole('button', { name: 'Add task' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Write a title for the task.');
    await userEvent.type(taskTitle, 'Save 15 articles');
    expect(form.getByRole('button', { name: 'Add task' })).toBeEnabled();
    await userEvent.click(form.getByRole('button', { name: 'Add task' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Its step, goal and dream have no date, so choose a due date.');
    expect(taskApi.createTask).not.toHaveBeenCalled();
    await userEvent.type(form.getByLabelText('Due date (optional)'), '2027-02-01');
    await userEvent.click(form.getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({ dueDate: '2027-02-01' }), expect.any(String)));
  });

  it('lets a task in a step with no date take its goal\'s date (V38.17)', async () => {
    renderTree({ steps: [{ ...literature, targetDate: undefined }, rationale] });
    await openAdd('task', 'Search literature');
    const taskTitle = screen.getByRole('textbox', { name: 'New task title' });
    const form = within(taskTitle.closest('form') as HTMLElement);
    await userEvent.type(taskTitle, 'Save 15 articles');
    expect(screen.getByText(/No date chosen: due with the goal on/)).toBeInTheDocument();
    await userEvent.click(form.getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({
      stepId: 20, dueDate: conceptNote.targetDate,
    }), expect.any(String)));
  });

  it('changes the status of a goal, a step and a task from the row', async () => {
    renderTree();
    const pick = async (title: string, option: string) => {
      await userEvent.click(screen.getByRole('combobox', { name: `Status of ${title}` }));
      await userEvent.click(await screen.findByRole('option', { name: option }));
    };
    await pick('Prepare one concept note', 'Waiting');
    expect(goalApi.updateGoalStatus).toHaveBeenCalledWith('token', 10, 'WAITING');
    await pick('Search literature', 'In progress');
    expect(stepApi.updateStepStatus).toHaveBeenCalledWith('token', 20, 'IN_PROGRESS');
    await pick('Become a researcher', 'Paused');
    expect(dreamApi.updateDream).toHaveBeenCalledWith('token', 1, expect.objectContaining({ status: 'PAUSED' }));
  });

  it('suggests completing the step when its last task is completed (BR-11)', async () => {
    renderTree();
    await userEvent.click(screen.getByRole('combobox', { name: 'Status of Search PubMed' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Completed' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 30, 'COMPLETED');
    expect(await screen.findByRole('button', { name: 'Complete step' })).toBeInTheDocument();
  });

  it('holds a high-priority moonshot dream at the decision gate when set to Active (FR-55.1)', async () => {
    const moonshot = { ...dream, status: 'IDEA' as const, moonshot: true, priority: 'CRITICAL' as const, decisionGateClearedAt: null };
    renderTree({ dream: moonshot });
    await userEvent.click(screen.getByRole('combobox', { name: 'Status of Become a researcher' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Active' }));
    expect(dreamApi.updateDream).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog', { name: 'Edit Dream' });
    for (const question of DECISION_CHECKLIST_QUESTIONS) {
      await userEvent.click(within(within(dialog).getByRole('group', { name: question.label })).getByRole('button', { name: 'No' }));
    }
    expect(within(dialog).getByText('All eight answered — this checklist clears the gate on save.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(dreamApi.updateDream).toHaveBeenCalledWith('token', 1, expect.objectContaining({ status: 'ACTIVE', decisionSkippedResearch: false }));
  });

  it('edits the dream in its form, and a goal, a step and a task in the record drawer (FR-47-12)', async () => {
    renderTree();
    await menu('Become a researcher', 'Dream actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Dream' });
    expect(within(dialog).getByRole('textbox', { name: /^Why Important/ })).toHaveValue('Help my community');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(dreamApi.updateDream).toHaveBeenCalledWith('token', 1, expect.objectContaining({ title: 'Become a researcher' }));

    for (const [title, label, kind, id] of [
      ['Learn AI research tools', 'Goal actions', 'goal', 11], ['Write rationale', 'Step actions', 'step', 21],
      ['Search PubMed', 'Task actions', 'task', 30],
    ] as const) {
      await menu(title, label);
      await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
      expect(await screen.findByText(`Detail of ${kind} ${id}`)).toBeInTheDocument();
      expect(currentLocation()).toBe(`/?open=${id}&openKind=${kind}`);
      await userEvent.click(screen.getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(screen.queryByText(`Detail of ${kind} ${id}`)).not.toBeInTheDocument());
      // Closing returns focus to the row that opened it (AC-47-12).
      await waitFor(() => expect(item(title)).toHaveFocus());
    }
    // No second edit form for these records remains (NFR-47-04).
    expect(screen.queryByRole('dialog', { name: /Edit (Goal|Step|Task)/ })).not.toBeInTheDocument();
  });

  it('cancels the dream form without saving', async () => {
    renderTree();
    await menu('Become a researcher', 'Dream actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Edit Dream' })).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(dreamApi.updateDream).not.toHaveBeenCalled();
  });

  it('archives a goal, a step and a task after confirming, showing what goes with them', async () => {
    renderTree();
    await menu('Learn AI research tools', 'Goal actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(await screen.findByText(/also archives 2 steps and 2 tasks/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(goalApi.archiveGoal).toHaveBeenCalledWith('token', 11);

    await menu('Search literature', 'Step actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(await screen.findByText(/also archives 2 tasks/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(stepApi.archiveStep).toHaveBeenCalledWith('token', 20);

    await menu('Search PubMed', 'Task actions');
    // V102 (FR-102-09): a single task goes with one press; Undo follows.
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(taskApi.archiveTask).toHaveBeenCalledWith('token', 30);
  });

  it('shows why an archived row was archived (V29 AR-FR-09)', () => {
    renderTree({ goals: [conceptNote, { ...tools, archived: true, archiveReason: 'Done another way' }] });
    expect(within(item('Learn AI research tools')).getByText('Archived: Done another way')).toBeInTheDocument();
  });

  it('archives the ticked rows at once, skipping rows under a ticked row (V29 AR-FR-07, AR-FR-08)', async () => {
    const { onDataChange } = renderTree();
    // FR-47-08: no tick boxes until Select is on (AC-47-01).
    expect(screen.queryByRole('checkbox', { name: 'Select Learn AI research tools' })).not.toBeInTheDocument();
    await selectMode();
    expect(screen.queryByRole('button', { name: /Archive selected/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Learn AI research tools' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search literature' }));
    // Under the ticked step: archived with it, not on its own.
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
    expect(screen.getAllByText('3 selected').length).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole('button', { name: 'Archive selected (3)' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Archive' }));

    await waitFor(() => expect(onDataChange).toHaveBeenCalled());
    expect(goalApi.archiveGoal).toHaveBeenCalledWith('token', 11);
    expect(stepApi.archiveStep).toHaveBeenCalledWith('token', 20);
    expect(taskApi.archiveTask).not.toHaveBeenCalled();
    // The selection is cleared after archiving.
    expect(screen.queryByRole('button', { name: /Archive selected/ })).not.toBeInTheDocument();
  });

  it('archives the whole dream when its row is ticked (V29 D-29-5)', async () => {
    renderTree();
    await selectMode();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Become a researcher' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive selected (2)' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(dreamApi.archiveDream).toHaveBeenCalledWith('token', 1));
    expect(taskApi.archiveTask).not.toHaveBeenCalled();
  });

  it('clears the selection with Clear', async () => {
    renderTree();
    await selectMode();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('checkbox', { name: 'Select Search PubMed' })).not.toBeChecked();
    expect(screen.queryByRole('button', { name: /Archive selected/ })).not.toBeInTheDocument();
  });

  describe('ticking archived rows (V38.15)', () => {
    const archivedPlan = () => ({
      goals: [conceptNote, { ...tools, archived: true }],
      steps: [{ ...literature, archived: true }, rationale],
      tasks: [{ ...pubmed, archived: true }, scholar],
    });

    it('gives archived rows a tick box, with Restore and Delete permanently for them and Archive for active rows', async () => {
      renderTree(archivedPlan());
      await selectMode();
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Learn AI research tools' }));
      expect(screen.getByRole('button', { name: 'Restore selected (1)' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Delete permanently (1)' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Archive selected/ })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Write rationale' }));
      expect(screen.getAllByText('2 selected').length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: 'Archive selected (1)' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Restore selected (1)' })).toBeInTheDocument();
    });

    it('restores every ticked archived row in one request, parents first (V102, NFR-102-01)', async () => {
      const { onDataChange } = renderTree(archivedPlan());
      await selectMode();
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search literature' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Learn AI research tools' }));
      await userEvent.click(screen.getByRole('button', { name: 'Restore selected (3)' }));

      await waitFor(() => expect(onDataChange).toHaveBeenCalled());
      expect(archiveApi.restoreRecords).toHaveBeenCalledTimes(1);
      expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', {
        items: [{ kind: 'GOAL', id: 11 }, { kind: 'STEP', id: 20 }, { kind: 'TASK', id: 30 }],
      });
      expect(screen.queryByRole('button', { name: /Restore selected/ })).not.toBeInTheDocument();
    });

    it('deletes the ticked archived rows for good after a warning, skipping rows under a ticked row', async () => {
      const { onDataChange } = renderTree(archivedPlan());
      await selectMode();
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search literature' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
      await userEvent.click(screen.getByRole('button', { name: 'Delete permanently (2)' }));
      const dialog = await screen.findByRole('dialog');
      expect(dialog).toHaveTextContent('Delete 2 archived items for good? Everything under them is deleted too. This cannot be undone.');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Delete permanently' }));

      await waitFor(() => expect(onDataChange).toHaveBeenCalled());
      expect(stepApi.permanentlyDeleteStep).toHaveBeenCalledWith('token', 20);
      expect(taskApi.permanentlyDeleteTask).not.toHaveBeenCalled();
    });

    it('drops archived rows from the selection when they are hidden again', async () => {
      const plan = archivedPlan();
      function Harness() {
        const [showArchived, setShowArchived] = useState(true);
        return (
          <>
            <button type="button" onClick={() => setShowArchived(false)}>Hide archived</button>
            <VisionMapTree dream={dream} visionAreaName="Career" token="token" onDataChange={vi.fn()}
              goals={plan.goals.filter((goal) => showArchived || !goal.archived)}
              steps={plan.steps.filter((step) => showArchived || !step.archived)}
              tasks={plan.tasks.filter((task) => showArchived || !task.archived)} />
          </>
        );
      }
      renderPage(<Harness />, { auth: { user: ME } });
      await selectMode();
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Learn AI research tools' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Write rationale' }));
      await userEvent.click(screen.getByRole('button', { name: 'Hide archived' }));
      expect(await screen.findByRole('button', { name: 'Archive selected (1)' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Restore selected/ })).not.toBeInTheDocument();
    });
  });

  it('reports how many were archived when one in the selection fails', async () => {
    vi.mocked(stepApi.archiveStep).mockRejectedValue(new Error('Server error'));
    renderTree();
    await selectMode();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Learn AI research tools' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search literature' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive selected (2)' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Archive' }));
    // V94 (FR-94-27): the question stays open and names the one that failed.
    const dialog = await expectErrorInDialog('1 of 2 archived.');
    expect(dialog.getByRole('listitem')).toHaveTextContent('Search literature: Server error');
  });

  it('restores or permanently deletes archived goals, steps and tasks', async () => {
    renderTree({
      goals: [conceptNote, { ...tools, archived: true }],
      steps: [{ ...literature, archived: true }, rationale],
      tasks: [{ ...pubmed, archived: true }],
    });
    await menu('Learn AI research tools', 'Goal actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'GOAL', id: 11 }] });
    await menu('Search literature', 'Step actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete permanently' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /Delete/ }));
    expect(stepApi.permanentlyDeleteStep).toHaveBeenCalledWith('token', 20);
    await menu('Search PubMed', 'Task actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'TASK', id: 30 }] });
  });

  it('archives and permanently deletes the dream itself', async () => {
    const { unmount } = renderTree();
    await menu('Become a researcher', 'Dream actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(await screen.findByText(/2 goals, 2 steps and 2 tasks/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(dreamApi.archiveDream).toHaveBeenCalledWith('token', 1);
    unmount();

    renderTree({ dream: { ...dream, archived: true } });
    await menu('Become a researcher', 'Dream actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'DREAM', id: 1 }] });
  });

  it('moves through the tree with the arrow keys, collapses and expands, and renames with Enter', async () => {
    renderTree();
    item('Become a researcher').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(item('Prepare one concept note')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(screen.queryByText('Search literature', { selector: '.map-title' })).not.toBeInTheDocument());
    await userEvent.keyboard('{ArrowRight}');
    expect(await screen.findByText('Search literature', { selector: '.map-title' })).toBeInTheDocument();
    await userEvent.keyboard('{ArrowRight}');
    expect(item('Search literature')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(item('Prepare one concept note')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(item('Become a researcher')).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}{Enter}');
    const rename = screen.getByRole('textbox', { name: 'Rename' });
    await userEvent.clear(rename);
    await userEvent.type(rename, 'Prepare a concept note{Enter}');
    expect(goalApi.updateGoal).toHaveBeenCalledWith('token', 10, expect.objectContaining({ title: 'Prepare a concept note' }));
  });

  it('cancels a rename with Escape, and skips saving an unchanged title', async () => {
    renderTree();
    item('Search literature').focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('textbox', { name: 'Rename' })).not.toBeInTheDocument();
    item('Search PubMed').focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Enter}');
    expect(taskApi.updateTask).not.toHaveBeenCalled();
  });

  it('renames a step and a task in place', async () => {
    renderTree();
    item('Search literature').focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.type(screen.getByRole('textbox', { name: 'Rename' }), ' (PubMed first){Enter}');
    expect(stepApi.updateStep).toHaveBeenCalledWith('token', 20, expect.objectContaining({ title: 'Search literature (PubMed first)' }));
    await settle();
    item('Search PubMed').focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.type(screen.getByRole('textbox', { name: 'Rename' }), ' and Scopus{Enter}');
    expect(taskApi.updateTask).toHaveBeenCalledWith('token', 30, expect.objectContaining({ title: 'Search PubMed and Scopus' }));
  });

  it('reorders goals by dragging the handle of one onto another', async () => {
    renderTree();
    // jsdom has no drag data, so the events carry a minimal one.
    const data = new Map<string, string>();
    const dataTransfer = { effectAllowed: '', dropEffect: '', setData: (k: string, v: string) => data.set(k, v), getData: (k: string) => data.get(k) ?? '' };
    fireEvent.dragStart(item('Learn AI research tools').querySelector('.map-grip') as HTMLElement, { dataTransfer });
    fireEvent.dragOver(item('Prepare one concept note'), { dataTransfer });
    fireEvent.drop(item('Prepare one concept note'), { dataTransfer });
    await waitFor(() => expect(goalApi.reorderGoals).toHaveBeenCalledWith('token', 1, [11, 10]));
  });

  it('narrows the tree with the page’s filters, and clears them when nothing matches (FR-47-04)', async () => {
    const onClearPageFilters = vi.fn();
    renderPage(
      <VisionMapTree dream={dream} visionAreaName="Career" goals={[conceptNote, tools]} steps={[literature, rationale]} tasks={[pubmed, scholar]}
        token="token" onDataChange={vi.fn()} statusFilter="BLOCKED" onClearPageFilters={onClearPageFilters} />,
      { auth: { user: ME } },
    );
    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClearPageFilters).toHaveBeenCalled();
  });

  it('shows why a status change failed', async () => {
    vi.mocked(goalApi.updateGoalStatus).mockRejectedValue(new Error('Steps are still open.'));
    renderTree();
    await userEvent.click(screen.getByRole('combobox', { name: 'Status of Prepare one concept note' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Completed' }));
    expect(await screen.findByText('Steps are still open.')).toBeInTheDocument();
  });

  it('permanently deletes an archived dream, goal and task, and restores a step', async () => {
    const onDreamPermanentlyDeleted = vi.fn();
    renderPage(
      <VisionMapTree
        dream={{ ...dream, archived: true }} visionAreaName="Career" token="token" onDataChange={vi.fn().mockResolvedValue(undefined)}
        onDreamPermanentlyDeleted={onDreamPermanentlyDeleted}
        goals={[{ ...conceptNote, archived: true }]} steps={[{ ...literature, archived: true }]} tasks={[{ ...pubmed, archived: true }]}
      />,
      { auth: { user: ME } },
    );
    const deleteVia = async (title: string, label: string) => {
      await menu(title, label);
      await userEvent.click(screen.getByRole('menuitem', { name: 'Delete permanently' }));
      await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /Delete/ }));
    };
    await deleteVia('Search PubMed', 'Task actions');
    expect(taskApi.permanentlyDeleteTask).toHaveBeenCalledWith('token', 30);
    await deleteVia('Prepare one concept note', 'Goal actions');
    expect(goalApi.permanentlyDeleteGoal).toHaveBeenCalledWith('token', 10);
    await menu('Search literature', 'Step actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'STEP', id: 20 }] });
    await deleteVia('Become a researcher', 'Dream actions');
    await waitFor(() => expect(onDreamPermanentlyDeleted).toHaveBeenCalled());
  });

  it('jumps to the add row with "n" on a row', async () => {
    renderTree();
    item('Prepare one concept note').focus();
    await userEvent.keyboard('n');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'New step title' })).toHaveFocus());
    item('Search PubMed').focus();
    await userEvent.keyboard('n');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'New task title' })).toHaveFocus());
  });

  it('shows why an archive or an add failed', async () => {
    vi.mocked(stepApi.archiveStep).mockRejectedValue(new Error('Step is in use.'));
    vi.mocked(stepApi.createStep).mockRejectedValue(new Error('Owner is required.'));
    vi.mocked(taskApi.createTask).mockRejectedValue(new Error('Due date is required.'));
    vi.mocked(goalApi.createGoal).mockRejectedValue(new Error('Title is too long.'));
    renderTree();

    await menu('Search literature', 'Step actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    // V94 (B-1): in the question that was asked, not on the row behind it.
    const question = await expectErrorInDialog('Step is in use.');
    await userEvent.click(question.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await openAdd('step', 'Prepare one concept note');
    const stepTitle = screen.getByRole('textbox', { name: 'New step title' });
    await userEvent.type(stepTitle, 'Draft methodology');
    await userEvent.type(screen.getByLabelText(/^Step target date/), '2027-04-01');
    await userEvent.click(within(stepTitle.closest('form') as HTMLElement).getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Owner is required.')).toBeInTheDocument();

    await openAdd('task', 'Search literature');
    const taskTitle = screen.getByRole('textbox', { name: 'New task title' });
    const taskForm = within(taskTitle.closest('form') as HTMLElement);
    await userEvent.type(taskTitle, 'Save articles');
    await userEvent.type(taskForm.getByLabelText(/^Due date/), '2027-02-01');
    await userEvent.click(taskForm.getByRole('button', { name: 'Add task' }));
    expect(await screen.findByText('Due date is required.')).toBeInTheDocument();

    await openAdd('goal', 'Become a researcher');
    const goalTitle = screen.getByRole('textbox', { name: 'New goal title' });
    await userEvent.type(goalTitle, 'x');
    await userEvent.click(within(goalTitle.closest('form') as HTMLElement).getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Title is too long.')).toBeInTheDocument();
  });

  it('shows why the dream’s own changes failed', async () => {
    vi.mocked(dreamApi.updateDream).mockRejectedValue(new Error('Target date is before its goals.'));
    vi.mocked(dreamApi.archiveDream).mockRejectedValue(new Error('Dream is shared.'));
    renderTree();
    await menu('Become a researcher', 'Dream actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Edit Dream' })).getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Target date is before its goals.')).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    await menu('Become a researcher', 'Dream actions');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('Dream is shared.')).toBeInTheDocument();
  });
});
