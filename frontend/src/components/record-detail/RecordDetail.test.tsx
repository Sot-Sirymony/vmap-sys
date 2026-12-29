import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expectErrorInDialog } from '../../test/dialogErrors';
import * as archiveApi from '../../api/archiveApi';
import * as cohortApi from '../../api/cohortApi';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as obstacleApi from '../../api/obstacleApi';
import * as planMoveApi from '../../api/planMoveApi';
import * as progressLogApi from '../../api/progressLogApi';
import * as recordChangeApi from '../../api/recordChangeApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { anImpact, counts, mockArchiveApi } from '../../test/archive';
import { answerEmptyLists } from '../../test/apiMocks';
import { aDream, aGoal, aStep, aTask, aVisionArea } from '../../test/builders';
import { currentLocation, renderPage } from '../../test/render';
import { RecordDetail } from './RecordDetail';

// V134: no money and no early warnings, unless a test is about them.
vi.mock('../../api/moneyApi', async () => {
  const { aCost, aMoney } = await import('../../test/money');
  return { getDreamMoney: vi.fn(async () => aMoney()), getStepCost: vi.fn(async () => aCost()), listEarlyWarnings: vi.fn(async () => []) };
});
vi.mock('../../api/archiveApi');
vi.mock('../../api/cohortApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/obstacleApi');
vi.mock('../../api/planMoveApi');
vi.mock('../../api/progressLogApi');
vi.mock('../../api/recordChangeApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/visionAreaApi');
vi.mock('../../api/apiClient', async (original) => ({
  ...(await original<typeof import('../../api/apiClient')>()),
  fetchAllPages: vi.fn().mockResolvedValue([]),
}));

/**
 * BRD 41 §5.1 — the record detail: breadcrumbs, click-to-edit, the status
 * button running the business rules, the Details panel, activity tabs, and a
 * read-only view for coaches.
 */
describe('RecordDetail (BRD 41 §5.1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    mockArchiveApi();
    answerEmptyLists([cohortApi, dreamApi, goalApi, obstacleApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(cohortApi.listMyCoachComments).mockResolvedValue([
      { id: 9, coachName: 'Coach Dara', targetType: 'STEP', targetId: 4, body: 'Try the library database first.', createdAt: '2026-12-01T09:00:00Z' },
    ]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 2, visionAreaId: 1, title: 'Become a researcher' })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 3, code: 'G-003', dreamId: 2, title: 'Prepare one concept note' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 4, code: 'S-004', goalId: 3, title: 'Search literature', status: 'IN_PROGRESS' })]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([
      aTask({ id: 5, code: 'T-005', stepId: 4, title: 'Search PubMed', owner: 'Sok', status: 'IN_PROGRESS', progressPercent: 40, createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-02T08:00:00Z' }),
    ]);
    vi.mocked(taskApi.getTaskActivity).mockResolvedValue({
      progress: [{ id: 1, before: 0, after: 40, note: 'Saved six articles', loggedAt: '2026-12-02T08:00:00Z' }],
      history: [
        { fromStatus: 'NOT_STARTED', toStatus: 'IN_PROGRESS', changedAt: '2026-12-02T07:00:00Z' },
        { fromStatus: null, toStatus: 'NOT_STARTED', changedAt: '2026-12-01T08:00:00Z' },
      ],
    });
    vi.mocked(taskApi.updateTask).mockImplementation(async (_token, id, request) => aTask({ id, ...request }));
    vi.mocked(taskApi.updateTaskStatus).mockImplementation(async (_token, id, status) => aTask({ id, status: status as never }));
    vi.mocked(goalApi.updateGoalStatus).mockImplementation(async (_token, id) => aGoal({ id }));
    vi.mocked(progressLogApi.createProgressLog).mockResolvedValue({} as never);
  });

  const openTask = (props: Partial<Parameters<typeof RecordDetail>[0]> = {}) =>
    renderPage(<RecordDetail kind="task" id={5} token="token" userName="Test Participant" variant="drawer" onClose={vi.fn()} {...props} />);

  it('shows the breadcrumbs, the title, the code and the Details panel', async () => {
    openTask();
    expect(await screen.findByRole('button', { name: /^Edit Title/ })).toHaveTextContent('Search PubMed');
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(crumbs).getByText('Career')).toBeInTheDocument();
    expect(within(crumbs).getByText('Become a researcher')).toBeInTheDocument();
    expect(within(crumbs).getByText('Prepare one concept note')).toBeInTheDocument();
    expect(within(crumbs).getByText('T-005')).toHaveClass('record-code');
    expect(screen.getByLabelText('Owner')).toHaveValue('Sok');
    expect(screen.getByText(/^Created (?!as)/)).toBeInTheDocument();
    expect(screen.getByText(/^Updated /)).toBeInTheDocument();
  });

  it('saves a title through the existing update request (click-to-edit)', async () => {
    const user = userEvent.setup();
    openTask();
    await user.click(await screen.findByRole('button', { name: /^Edit Title/ }));
    const field = screen.getByLabelText('Title');
    await user.clear(field);
    await user.type(field, 'Search PubMed and Scopus{Enter}');
    expect(taskApi.updateTask).not.toHaveBeenCalled();
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(taskApi.updateTask).toHaveBeenCalledWith('token', 5, expect.objectContaining({ title: 'Search PubMed and Scopus', stepId: 4, owner: 'Sok' }));
  });

  it('cancels click-to-edit with Esc and rejects an empty title', async () => {
    const user = userEvent.setup();
    openTask();
    await user.click(await screen.findByRole('button', { name: /^Edit Title/ }));
    await user.clear(screen.getByLabelText('Title'));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('Title cannot be empty.');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: /^Edit Title/ })).toHaveTextContent('Search PubMed');
    expect(taskApi.updateTask).not.toHaveBeenCalled();
  });

  const choose = async (name: string) => {
    await userEvent.click(await screen.findByRole('button', { name: 'More actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name }));
  };

  describe('Move to… and the order of the plan (V115)', () => {
    const moved: planMoveApi.PlanMoveResult = {
      kind: 'GOAL', id: 3, parentId: 8, parentTitle: 'Write a book', position: 1, count: 1, removedLinks: [], later: null, parents: [], undo: 'signed',
    };
    beforeEach(() => {
      vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 2, visionAreaId: 1, title: 'Become a researcher' }), aDream({ id: 8, title: 'Write a book' })]);
    });

    it('moves a goal to another dream, with Try again after a refusal, and shows it there (AC-115-05)', async () => {
      vi.mocked(planMoveApi.movePlanItem).mockRejectedValueOnce(new Error('That dream is archived.')).mockResolvedValue(moved);
      openTask({ kind: 'goal', id: 3 });
      await choose('Move to…');
      const window = await screen.findByRole('dialog', { name: 'Move to…' });
      expect(window).toHaveTextContent('Now under the dream "Become a researcher"');
      await userEvent.click(within(window).getByRole('button', { name: 'Write a book' }));
      expect(await screen.findByText('That dream is archived.')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(await screen.findByText('Moved to "Write a book", as goal 1 of 1.')).toBeInTheDocument();
      expect(planMoveApi.movePlanItem).toHaveBeenLastCalledWith('token', 'goal', 3, 8);
      await userEvent.click(screen.getByRole('button', { name: 'Show' }));
      expect(currentLocation()).toBe('/dreams/8?show=goal-3');
    });

    it.each([['task', 5, 'Now under the step "Search literature"'], ['step', 4, 'Now under the goal "Prepare one concept note"']] as const)(
      'names the present parent of a %s, and says when there is no other place', async (kind, id, now) => {
        openTask({ kind, id });
        await choose('Move to…');
        const window = await screen.findByRole('dialog', { name: 'Move to…' });
        expect(window).toHaveTextContent(now);
        expect(window).toHaveTextContent('There is nowhere else to move it. Completed and archived places are not offered.');
      });

    it('lists the steps in the order of the plan with number and target date (AC-115-10, FR-115-23)', async () => {
      vi.mocked(stepApi.listSteps).mockResolvedValue([
        aStep({ id: 4, code: 'S-004', goalId: 3, title: 'Search literature', sequenceNumber: 2, targetDate: '2030-03-05' }),
        aStep({ id: 9, code: 'S-009', goalId: 3, title: 'Select a topic', sequenceNumber: 1 }),
      ]);
      openTask({ kind: 'goal', id: 3 });
      const rows = within(await screen.findByRole('table')).getAllByRole('row').slice(1);
      expect(rows.map((row) => within(row).getAllByRole('cell').slice(0, 3).map((cell) => cell.textContent))).toEqual([
        ['1', 'S-009', 'Select a topic'], ['2', 'S-004', 'Search literature']]);
      expect(within(rows[1]).getByText(/Mar 5, 2030/)).toBeInTheDocument();
    });

    it('lists the due date of the tasks of a step', async () => {
      openTask({ kind: 'step', id: 4 });
      expect(within(await screen.findByRole('table')).getByRole('columnheader', { name: 'Due date' })).toBeInTheDocument();
    });
  });

  it('shows both numbers of a typed progress, and goes back to the worked-out one (V115, AC-115-13)', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 3, code: 'G-003', dreamId: 2, title: 'Prepare one concept note', progressPercent: 80, progressCustom: true })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 4, goalId: 3, title: 'Search literature', progressPercent: 45 })]);
    vi.mocked(goalApi.clearGoalCustomProgress).mockResolvedValue(aGoal({ id: 3 }));
    renderPage(<RecordDetail kind="goal" id={3} token="token" variant="page" />);
    expect(await screen.findByText('Typed by you: 80%. Worked out from its steps: 45%.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '80%. How is this worked out?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Use 45%' }));
    expect(goalApi.clearGoalCustomProgress).toHaveBeenCalledWith('token', 3);
    await waitFor(() => expect(goalApi.listGoals).toHaveBeenCalledTimes(2));
  });

  it('archives a task with one press and undoes it (V102, FR-102-06, FR-102-09)', async () => {
    vi.mocked(taskApi.archiveTask).mockRejectedValueOnce(new Error('It is still in use.')).mockResolvedValue(undefined);
    openTask();
    await choose('Archive');
    expect(await screen.findByRole('alert')).toHaveTextContent('It is still in use.');
    await choose('Archive');
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'TASK', id: 5 }] });
  });

  it('asks before archiving a step with tasks, and offers what an earlier restore left archived (V102)', async () => {
    vi.mocked(stepApi.getStepArchiveImpact).mockResolvedValue({ tasks: 3 } as never);
    vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact({ staysBelow: counts({ tasks: 6 }) }));
    renderPage(<RecordDetail kind="step" id={4} token="token" variant="page" />);
    expect(await screen.findByText('6 tasks under this step are still archived.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Look at them' })).toHaveAttribute('href', '/dreams/2?archived=1');
    await choose('Archive');
    const question = within(await screen.findByRole('dialog'));
    expect(question.getByText(/also archives 3 tasks/)).toBeInTheDocument();
    expect(stepApi.archiveStep).not.toHaveBeenCalled();
    await userEvent.click(question.getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(stepApi.archiveStep).toHaveBeenCalledWith('token', 4));
  });

  it('restores an archived goal with what went with it (V102)', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 3, code: 'G-003', dreamId: 2, title: 'Prepare one concept note', archived: true })]);
    renderPage(<RecordDetail kind="goal" id={3} token="token" variant="page" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Restore' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'GOAL', id: 3 }] });
    vi.mocked(archiveApi.restoreRecords).mockRejectedValue(new Error('Server is down.'));
    await userEvent.click(screen.getByRole('button', { name: 'Restore' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Server is down.');
  });

  it('asks for a blocker reason before marking a task Blocked (rule 6)', async () => {
    const user = userEvent.setup();
    openTask();
    await user.click(await screen.findByRole('button', { name: /^Status: In progress/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Blocked' }));
    expect(taskApi.updateTaskStatus).not.toHaveBeenCalled();
    const dialog = await screen.findByRole('dialog', { name: 'What is blocking this task?' });
    await user.click(within(dialog).getByRole('button', { name: 'Mark blocked' }));
    expect(within(dialog).getByLabelText('Blocker reason')).toHaveAccessibleDescription('A blocked task needs a blocker reason.');
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Check the marked fields.');
    await user.type(within(dialog).getByLabelText('Blocker reason'), 'No library access');
    await user.click(within(dialog).getByRole('button', { name: 'Mark blocked' }));
    expect(taskApi.updateTask).toHaveBeenCalledWith('token', 5, expect.objectContaining({ status: 'BLOCKED', blockerReason: 'No library access' }));
  });

  it('V94 (AC-94-10): keeps the reason when marking a task Blocked fails', async () => {
    const user = userEvent.setup();
    vi.mocked(taskApi.updateTask).mockRejectedValueOnce(new Error('The server is busy.'));
    openTask();
    await user.click(await screen.findByRole('button', { name: /^Status: In progress/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Blocked' }));
    await user.type(await screen.findByLabelText('Blocker reason'), 'No library access');
    await user.click(screen.getByRole('button', { name: 'Mark blocked' }));
    const dialog = await expectErrorInDialog('The server is busy.');
    expect(dialog.getByLabelText('Blocker reason')).toHaveValue('No library access');
    await user.click(dialog.getByRole('button', { name: 'Mark blocked' }));
    await waitFor(() => expect(screen.queryByLabelText('Blocker reason')).not.toBeInTheDocument());
  });

  it('changes another status through the status endpoint', async () => {
    const user = userEvent.setup();
    openTask();
    await user.click(await screen.findByRole('button', { name: /^Status: In progress/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Waiting' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 5, 'WAITING');
  });

  it('fills the owner with the signed-in user from the Me button', async () => {
    const user = userEvent.setup();
    openTask();
    await user.click(await screen.findByRole('button', { name: 'Me' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(taskApi.updateTask).toHaveBeenCalledWith('token', 5, expect.objectContaining({ owner: 'Test Participant' }));
  });

  it('lists progress, status changes and the step’s coach comments in the activity tabs', async () => {
    const user = userEvent.setup();
    openTask();
    expect(await screen.findByText('Progress 0% → 40%')).toBeInTheDocument();
    expect(screen.getByText('Saved six articles')).toBeInTheDocument();
    expect(screen.getByText('Try the library database first.')).toBeInTheDocument();
    expect(screen.getByText('On step S-004')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Comments' }));
    expect(screen.queryByText('Progress 0% → 40%')).not.toBeInTheDocument();
    expect(screen.getByText('Try the library database first.')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'History' }));
    expect(screen.getByText('Created as')).toBeInTheDocument();
  });

  it('hides empty child sections', async () => {
    openTask();
    await screen.findByRole('button', { name: /^Edit Title/ });
    expect(screen.queryByRole('heading', { name: 'Obstacles on this task' })).not.toBeInTheDocument();
  });

  it('shows a coach a read-only record with no edit controls (rule 14)', async () => {
    openTask({ readOnly: true });
    expect(await screen.findByText('Search PubMed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Edit Title/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Status:/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'More actions' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Add to this/ })).not.toBeInTheDocument();
  });

  it('asks for the manual override before completing a goal with open steps (rule 8)', async () => {
    const user = userEvent.setup();
    renderPage(<RecordDetail kind="goal" id={3} token="token" variant="page" />);
    expect(await screen.findByRole('heading', { name: 'Steps' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Status: In progress/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Completed' }));
    expect(goalApi.updateGoalStatus).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'Complete anyway' }));
    expect(goalApi.updateGoalStatus).toHaveBeenCalledWith('token', 3, 'COMPLETED');
  });

  it('says so when the record is not found', async () => {
    renderPage(<RecordDetail kind="task" id={999} token="token" variant="page" />);
    expect(await screen.findByText(/This record was not found/)).toBeInTheDocument();
  });

  describe('dates (V112, FR-112-06)', () => {
    const open = (kind: 'task' | 'step' | 'goal', id: number) =>
      renderPage(<RecordDetail kind={kind} id={id} token="token" userName="Test Participant" variant="drawer" onClose={vi.fn()} />);
    const choose = async (label: string, date: string) => {
      fireEvent.change(await screen.findByLabelText(label), { target: { value: date } });
      await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled());
      await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    };

    beforeEach(() => {
      vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue([{ saved: true } as never]);
    });
    const changedTo = (kind: string, id: number, to: string | null) => waitFor(() => expect(recordChangeApi.applyRecordChanges)
      .toHaveBeenLastCalledWith('token', [expect.objectContaining({ kind, id, field: 'DATE', to })]));

    it('saves the start and due date of a task', async () => {
      open('task', 5);
      await choose('Start date', '2026-12-03');
      await waitFor(() => expect(taskApi.updateTask).toHaveBeenLastCalledWith('token', 5, expect.objectContaining({ startDate: '2026-12-03' })));
      await choose('Due date', '2027-02-15');
      await changedTo('TASK', 5, '2027-02-15');
    });

    it.each([
      ['step', 4, stepApi.updateStep, 'STEP'],
      ['goal', 3, goalApi.updateGoal, 'GOAL'],
    ] as const)('saves the dates of a %s', async (kind, id, update, changeKind) => {
      vi.mocked(update).mockResolvedValue({} as never);
      open(kind, id);
      await choose('Start date', '2027-03-01');
      await waitFor(() => expect(update).toHaveBeenLastCalledWith('token', id, expect.objectContaining({ startDate: '2027-03-01' })));
      await choose('Target date', '2027-03-04');
      await changedTo(changeKind, id, '2027-03-04');
    });

    it('offers Undo after a saved date, and puts the old one back (FR-112-07)', async () => {
      vi.mocked(stepApi.updateStep).mockResolvedValue({} as never);
      open('step', 4);
      await choose('Start date', '2027-03-01');
      await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
      await waitFor(() => expect(stepApi.updateStep).toHaveBeenCalledTimes(2));
      expect(stepApi.updateStep).toHaveBeenLastCalledWith('token', 4, expect.objectContaining({ startDate: null }));
    });

    it('keeps the new date, not saved, when the server refuses it', async () => {
      vi.mocked(recordChangeApi.applyRecordChanges).mockRejectedValue(new Error('Too late.'));
      open('task', 5);
      const field = await screen.findByLabelText<HTMLInputElement>('Due date');
      await choose('Due date', '2027-02-15');
      expect(await screen.findByText('Too late.')).toBeInTheDocument();
      expect(field).toHaveValue('2027-02-15');
      expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    });
  });
});
