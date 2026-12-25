import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as archiveApi from '../api/archiveApi';
import { mockArchiveApi } from '../test/archive';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as progressLogApi from '../api/progressLogApi';
import * as recordChangeApi from '../api/recordChangeApi';
import * as idealPartnerProfileApi from '../api/idealPartnerProfileApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aStep, aTask, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import { TasksBoardPage } from './TasksBoardPage';

vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/progressLogApi');
vi.mock('../api/recordChangeApi');
vi.mock('../api/idealPartnerProfileApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');
// V39: the Get help dialog has its own tests; here only that a Blocked task opens it, filled from the task.
vi.mock('../components/obstacles/GetHelpDialog', () => ({
  GetHelpDialog: ({ fromTask, onClose }: { fromTask?: { title: string; blockerReason?: string } | null; onClose: () => void }) => (
    <div role="dialog" aria-label="Get help">
      <p>{`From task: ${fromTask?.title} (${fromTask?.blockerReason})`}</p>
      <button type="button" onClick={onClose}>Close get help</button>
    </div>
  ),
}));

const ME = { id: 1, fullName: 'Sok Dara', email: 'dara@example.com', role: 'USER' };
const steps = [aStep({ id: 1, goalId: 1, title: 'Search literature' }), aStep({ id: 2, goalId: 2, title: 'Book a venue' })];
const pubmed = aTask({ id: 10, code: 'T-010', stepId: 1, title: 'Search PubMed', owner: 'Sok Dara', dueDate: '2020-01-31', priority: 'HIGH', sortOrder: 0 });
const scholar = aTask({ id: 11, code: 'T-011', stepId: 1, title: 'Search Google Scholar', owner: 'Sok Dara', dueDate: '2099-02-01', priority: 'MEDIUM', sortOrder: 1 });
const venue = aTask({ id: 12, code: 'T-012', stepId: 2, title: 'Call the venue', owner: 'Mentor', dueDate: '2099-03-01', priority: 'LOW', status: 'BLOCKED', blockerReason: 'No budget approved', sortOrder: 0 });

const row = (title: string) => screen.getByText(title, { selector: 'td *, td' }).closest('tr') as HTMLElement;
const openActions = (title: string) => userEvent.click(within(row(title)).getByRole('button', { name: 'Task actions' }));

async function chooseInBar(menu: string, choice: string) {
  const bar = document.querySelector('.bulk-actions-bar') as HTMLElement;
  await userEvent.click(within(bar).getByRole('button', { name: menu }));
  await userEvent.click(await screen.findByRole('menuitem', { name: choice }));
}

describe('TasksBoardPage (CLAUDE.md page 7)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, idealPartnerProfileApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([pubmed, scholar, venue]);
    vi.mocked(stepApi.listSteps).mockResolvedValue(steps);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 1, dreamId: 1, title: 'Prepare one concept note' }), aGoal({ id: 2, dreamId: 2, title: 'Host a workshop' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, visionAreaId: 1 }), aDream({ id: 2, visionAreaId: 1, title: 'Lead a team' })]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1 })]);
    vi.mocked(taskApi.createTask).mockResolvedValue(scholar);
    vi.mocked(taskApi.updateTask).mockResolvedValue(scholar);
    vi.mocked(taskApi.updateTaskStatus).mockResolvedValue(scholar);
    vi.mocked(recordChangeApi.applyRecordChanges).mockImplementation(async (_token, changes) => changes.map((change) => (
      { kind: change.kind, id: change.id, saved: true, undo: `undo-${change.id}` }
    )));
    vi.mocked(taskApi.archiveTask).mockResolvedValue(undefined);
    vi.mocked(taskApi.reorderTaskList).mockResolvedValue(undefined as never);
  });

  it('lists tasks with owner and due date, highlighting overdue and blocked ones (BR-9)', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    expect(await screen.findByText('Search PubMed', { selector: 'td *, td' })).toBeInTheDocument();
    expect(within(row('Search PubMed')).getAllByText('Sok Dara').length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    expect(screen.getByText('Search PubMed').closest('article')).toHaveClass('list-card--overdue');
    expect(screen.getByText('Call the venue').closest('article')).toHaveClass('list-card--blocked');
    expect(screen.getByText('No budget approved')).toBeInTheDocument();
    expect(screen.getByText('Search Google Scholar').closest('article')).not.toHaveClass('list-card--overdue');
  });

  it('shows the six Kanban columns and moves a task between them', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    for (const column of ['Not started', 'In progress', 'Waiting', 'Blocked', 'Completed', 'Paused']) {
      expect(screen.getByRole('heading', { level: 2, name: new RegExp(`^${column}`) })).toBeInTheDocument();
    }
    const card = screen.getByText('Search Google Scholar').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'In progress' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 11, 'IN_PROGRESS');
  });

  it('creates a task with the required owner, due date, priority and status, owned by me by default (BR-5, FR-22.2)', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: /^Owner/ })).toHaveValue('Sok Dara');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Title/ }), 'Save 15 articles');
    await userEvent.type(within(dialog).getByLabelText(/^Due Date/), '2027-02-15');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Create task' }).at(-1)!);
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({
      stepId: 1, title: 'Save 15 articles', owner: 'Sok Dara', dueDate: '2027-02-15', priority: 'HIGH', status: 'NOT_STARTED', energyDemand: 'NEUTRAL',
    })));
  });

  it('needs a blocker reason for a blocked task, and suggests who could help by what is missing (BR-6)', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByText(/^Blocker Reason/)).not.toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Title/ }), 'Buy a statistics licence');
    await userEvent.type(within(dialog).getByLabelText(/^Due Date/), '2027-02-15');
    // V99 (FR-99-04): not among the first fields.
    await userEvent.click(within(dialog).getByRole('button', { name: /^More details/ }));
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Blocked' }));

    await userEvent.click(within(dialog).getByRole('combobox', { name: "What's missing?" }));
    await userEvent.click(await screen.findByRole('option', { name: 'Money' }));
    expect(within(dialog).getByText('Financial partner or sponsor')).toBeInTheDocument();

    const reason = within(dialog).getByRole('textbox', { name: /^Blocker Reason/ });
    expect(reason).toBeRequired();
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Create task' }).at(-1)!);
    expect(taskApi.createTask).not.toHaveBeenCalled();

    await userEvent.type(reason, 'No budget for the licence');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Create task' }).at(-1)!);
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({ status: 'BLOCKED', blockerReason: 'No budget for the licence' })));
  });

  it('opens a new task under a step from a link, with a suggested title', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME }, route: '/tasks?create=task&parent=2&title=Email%20the%20venue' });
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: /^Title/ })).toHaveValue('Email the venue');
    await waitFor(() => expect(currentLocation()).toBe('/tasks'));
  });

  it('opens a task filled from an obstacle\'s suggested next task (V15, AH-FR-37)', async () => {
    renderPage(<TasksBoardPage />, {
      auth: { user: ME },
      route: '/tasks?create=task&parent=2&title=Email%20the%20librarian&owner=Me&priority=CRITICAL&dueDate=2027-03-01&description=Ask%20to%20renew',
    });
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('textbox', { name: /^Title/ })).toHaveValue('Email the librarian');
    expect(within(dialog).getByRole('textbox', { name: /^Owner/ })).toHaveValue('Me');
    expect(within(dialog).getByLabelText(/^Due Date/)).toHaveValue('2027-03-01');
    expect(within(dialog).getByRole('textbox', { name: /^Description/ })).toHaveValue('Ask to renew');
    await waitFor(() => expect(currentLocation()).toBe('/tasks'));
  });

  it('quick-adds a task owned by me with a due date (FR-22.1)', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.type(screen.getByPlaceholderText('New task title'), 'Summarize findings');
    await userEvent.type(screen.getByLabelText(/^Due date/), '2027-03-01');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({
      stepId: 1, title: 'Summarize findings', owner: 'Sok Dara', dueDate: '2027-03-01',
    })));
  });

  it('edits a task, and suggests completing its step when its last task is completed (BR-11)', async () => {
    vi.mocked(taskApi.listTasks).mockResolvedValue([pubmed, { ...scholar, status: 'COMPLETED' }, venue]);
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await openActions('Search PubMed');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit Task' });
    expect(within(dialog).getByRole('textbox', { name: /^Title/ })).toHaveValue('Search PubMed');
    // V99 (FR-99-04): not among the first fields.
    await userEvent.click(within(dialog).getByRole('button', { name: /^More details/ }));
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Completed' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(taskApi.updateTask).toHaveBeenCalledWith('token', 10, expect.objectContaining({ status: 'COMPLETED' }));
    expect(await screen.findByRole('button', { name: 'Complete step' })).toBeInTheDocument();
  });

  it('archives a task with one press, with Undo (V102, FR-102-09)', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search Google Scholar', { selector: 'td *, td' });
    await openActions('Search Google Scholar');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(taskApi.archiveTask).toHaveBeenCalledWith('token', 11);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'TASK', id: 11 }] });
  });

  it('filters by owner, overdue, one step, and search (CLAUDE.md page 7 filters)', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.type(screen.getByPlaceholderText('Any owner'), 'mentor');
    expect(screen.getByText('Call the venue', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Search PubMed', { selector: 'td *, td' })).not.toBeInTheDocument();
    await userEvent.clear(screen.getByPlaceholderText('Any owner'));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Overdue only' }));
    expect(screen.getByText('Search PubMed', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Search Google Scholar', { selector: 'td *, td' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Overdue only' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search tasks' }), 'budget');
    expect(screen.getByText('Call the venue', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Search PubMed', { selector: 'td *, td' })).not.toBeInTheDocument();
  });

  it('shows one step’s tasks from the address, and my overdue tasks in one click', async () => {
    const { unmount } = renderPage(<TasksBoardPage />, { auth: { user: ME }, route: '/tasks?stepId=2' });
    expect(await screen.findByText('Call the venue', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Search PubMed', { selector: 'td *, td' })).not.toBeInTheDocument();
    unmount();

    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.click(screen.getByText(/· My overdue/));
    expect(screen.getByText('Search PubMed', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Call the venue', { selector: 'td *, td' })).not.toBeInTheDocument();
  });

  it('sets the status or priority of selected tasks together', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search Google Scholar' }));
    await chooseInBar('Status', 'Waiting');
    await waitFor(() => expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith('token', [
      expect.objectContaining({ kind: 'TASK', id: 10, field: 'STATUS', to: 'WAITING' }),
      expect.objectContaining({ kind: 'TASK', id: 11, field: 'STATUS', to: 'WAITING' }),
    ], {}));
    expect(await screen.findByText('2 tasks set to Waiting.')).toBeInTheDocument();
    vi.mocked(recordChangeApi.undoRecordChanges).mockResolvedValue([{ kind: 'TASK', id: 10, saved: true }, { kind: 'TASK', id: 11, saved: true }]);
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(recordChangeApi.undoRecordChanges).toHaveBeenCalledWith('token', ['undo-10', 'undo-11']));

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Call the venue' }));
    await chooseInBar('Priority', 'Critical');
    await waitFor(() => expect(recordChangeApi.applyRecordChanges).toHaveBeenLastCalledWith('token', [
      expect.objectContaining({ id: 12, field: 'PRIORITY', to: 'CRITICAL' }),
    ], {}));
  });

  it('plans selected tasks for this or next week, clears them, and opens This week\'s plan (V68 GM-FR-02, GM-FR-03)', async () => {
    vi.mocked(taskApi.planTasksWeek).mockResolvedValue(undefined);
    vi.mocked(taskApi.getWeekPlan).mockResolvedValue({ weekStart: '2026-12-14', weekEnd: '2026-12-20', thisWeek: '2026-12-14',
      tasksDone: { planned: 0, done: 0, percent: null }, tasks: [], steps: [] });
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search Google Scholar' }));
    await chooseInBar('Week', 'Plan for next week');
    await waitFor(() => expect(taskApi.planTasksWeek).toHaveBeenCalledWith('token', [10, 11], expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)));
    expect(await screen.findByText('Updated 2 tasks.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
    await chooseInBar('Week', 'Clear planned week');
    await waitFor(() => expect(taskApi.planTasksWeek).toHaveBeenLastCalledWith('token', [10], ''));

    await userEvent.click(screen.getByRole('button', { name: "This week's plan" }));
    expect(await screen.findByText('No tasks planned for this week. Select tasks on Tasks and choose Plan for this week.')).toBeInTheDocument();
    expect(currentLocation()).toContain('view=week');
  });

  it('puts any task first, whatever its step, and shows why a move failed', async () => {
    vi.mocked(taskApi.updateTask).mockRejectedValue(new Error('A blocked task needs a reason.'));
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    // No order saved yet, so the list starts oldest first: 10, 11, 12.
    // "Call the venue" (another step) dropped onto the first task goes first.
    fireEvent.dragStart(row('Call the venue'));
    fireEvent.dragOver(row('Search PubMed'));
    fireEvent.drop(row('Search PubMed'));
    await waitFor(() => expect(taskApi.reorderTaskList).toHaveBeenCalledWith('token', [12, 10, 11]));

    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const card = screen.getByText('Search Google Scholar').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('combobox', { name: 'Move to status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Blocked' }));
    await userEvent.type(await screen.findByRole('textbox', { name: 'Blocker reason' }), 'No room');
    await userEvent.click(screen.getByRole('button', { name: 'Mark blocked' }));
    expect(await screen.findByText('A blocked task needs a reason.')).toBeInTheDocument();
  });

  it('points a blocked task to its step’s ideal partner profile', async () => {
    vi.mocked(idealPartnerProfileApi.listIdealPartnerProfiles).mockResolvedValue([{ id: 5, stepId: 2, archived: false }]);
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Call the venue', { selector: 'td *, td' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    expect(await screen.findByRole('link', { name: 'See the ideal partner' })).toHaveAttribute('href', '/partners');
  });

  it('starts with an explanation when there are no tasks', async () => {
    vi.mocked(taskApi.listTasks).mockResolvedValue([]);
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    expect(await screen.findByText('No tasks yet')).toBeInTheDocument();
    // V78 (FR-78-08): Create task stays the one solid button; the empty state's is an outline button.
    expect(screen.getByRole('button', { name: 'Create task' })).toHaveClass('MuiButton-contained');
    expect(screen.getByRole('button', { name: 'Create your first task' })).toHaveClass('MuiButton-outlined');
    await userEvent.click(screen.getByRole('button', { name: 'Create your first task' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('asks for a step first when there are none (FR-78-08)', async () => {
    vi.mocked(taskApi.listTasks).mockResolvedValue([]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([]);
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    const first = await screen.findByRole('button', { name: 'Create a step' });
    expect(first).toHaveClass('MuiButton-outlined');
    await userEvent.click(first);
    // V99 (FR-99-22): after the step, the task's form opens.
    expect(currentLocation()).toBe('/steps?create=step&then=task');
  });

  it.each([
    ['step', 'A task belongs to a step. Create a step first.', 'Create a step', '/steps?create=step&then=task'],
    ['goal', 'A task belongs to a step, and a step to a goal. Create a goal first.', 'Create a goal', '/goals?create=goal&then=step,task'],
    ['dream', 'A task belongs to a step of a dream. Start with your dream.', 'Start my first dream', '/plan/new?then=task'],
  ])('Create task without a %s says what is needed first and leads there (V99, AC-99-10)', async (missing, sentence, button, address) => {
    vi.mocked(taskApi.listTasks).mockResolvedValue([]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([]);
    if (missing !== 'step') vi.mocked(goalApi.listGoals).mockResolvedValue([]);
    if (missing === 'dream') vi.mocked(dreamApi.listDreams).mockResolvedValue([]);
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('No tasks yet');
    expect(screen.queryByRole('textbox', { name: /Search/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    const dialog = await screen.findByRole('dialog', { name: 'One thing first' });
    expect(dialog).toHaveTextContent(sentence);
    await userEvent.click(within(dialog).getByRole('button', { name: button }));
    expect(currentLocation()).toBe(address);
  });

  it('opens the create form from the dashboard’s "New Task" link, once', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME }, route: '/tasks?new=true' });
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await waitFor(() => expect(currentLocation()).toBe('/tasks'));
  });

  it('filters by due date range, priority, status, dream, goal and vision area', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.type(screen.getByLabelText(/^Due from/), '2099-02-15');
    expect(screen.getByText('Call the venue', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Search Google Scholar', { selector: 'td *, td' })).not.toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText(/^Due from/));
    await userEvent.type(screen.getByLabelText(/^Due to/), '2021-01-01');
    expect(screen.getByText('Search PubMed', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Call the venue', { selector: 'td *, td' })).not.toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText(/^Due to/));

    const pick = async (label: string, option: string) => {
      await userEvent.click(within(screen.getByText(label, { selector: 'label' })).getByRole('combobox'));
      await userEvent.click(await screen.findByRole('option', { name: option }));
    };
    await pick('Status', 'Blocked');
    expect(screen.getByText('Call the venue', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Search PubMed', { selector: 'td *, td' })).not.toBeInTheDocument();
  });

  it('narrows to a dream, a goal or a vision area from the address', async () => {
    const first = renderPage(<TasksBoardPage />, { auth: { user: ME }, route: '/tasks?dreamId=2' });
    expect(await screen.findByText('Call the venue', { selector: 'td *, td' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Search PubMed', { selector: 'td *, td' })).not.toBeInTheDocument());
    first.unmount();
    const second = renderPage(<TasksBoardPage />, { auth: { user: ME }, route: '/tasks?goalId=1' });
    expect(await screen.findByText('Search PubMed', { selector: 'td *, td' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Call the venue', { selector: 'td *, td' })).not.toBeInTheDocument());
    second.unmount();
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1 }), aVisionArea({ id: 9, name: 'Health' })]);
    renderPage(<TasksBoardPage />, { auth: { user: ME }, route: '/tasks?visionAreaId=9' });
    expect(await screen.findByText('No tasks match these filters.')).toBeInTheDocument();
  });

  it("starts and ends the week on the person's own day, not the UTC day", async () => {
    const zone = process.env.TZ;
    // 03:00 on 25 December in Cambodia, still 24 December in UTC.
    process.env.TZ = 'Asia/Phnom_Penh';
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T20:00:00Z') });
    try {
      vi.mocked(taskApi.listTasks).mockResolvedValue([
        { ...pubmed, title: 'Due yesterday', dueDate: '2026-12-24' }, { ...scholar, title: 'Due on the last day', dueDate: '2027-01-01' }]);
      renderPage(<TasksBoardPage />, { auth: { user: ME } });
      await screen.findByText('Due yesterday', { selector: 'td *, td' });
      await userEvent.click(screen.getByText(/· Due this week/));
      expect(await screen.findByText('Due on the last day', { selector: 'td *, td' })).toBeInTheDocument();
      expect(screen.queryByText('Due yesterday', { selector: 'td *, td' })).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });

  it('shows tasks due this week in one click, and cancels an edit', async () => {
    const soon = new Date();
    soon.setDate(soon.getDate() + 2);
    const iso = soon.toISOString().slice(0, 10);
    vi.mocked(taskApi.listTasks).mockResolvedValue([pubmed, { ...scholar, dueDate: iso }, venue]);
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.click(screen.getByText(/· Due this week/));
    expect(screen.getByText('Search Google Scholar', { selector: 'td *, td' })).toBeInTheDocument();
    expect(screen.queryByText('Call the venue', { selector: 'td *, td' })).not.toBeInTheDocument();

    await openActions('Search Google Scholar');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Edit Task' })).getByRole('button', { name: 'Cancel' }));
    expect(taskApi.updateTask).not.toHaveBeenCalled();
  });

  it('edits and archives a task from its board card', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search Google Scholar', { selector: 'td *, td' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const card = screen.getByText('Search Google Scholar').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('button', { name: 'Task actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(taskApi.archiveTask).toHaveBeenCalledWith('token', 11);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'TASK', id: 11 }] });
  });

  it('starts with Completed and Paused folded, and shows the 20 most recently completed (V88, AC-88-07, AC-88-12)', async () => {
    const done = Array.from({ length: 35 }, (_, index) => aTask({
      id: 100 + index, title: `Paper ${index + 1}`, status: 'COMPLETED', completedAt: `2026-01-${String((index % 28) + 1).padStart(2, '0')}T08:00:00Z`,
      updatedAt: `2026-02-01T08:00:${String(index).padStart(2, '0')}Z`,
    }));
    vi.mocked(taskApi.listTasks).mockResolvedValue([pubmed, ...done]);
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    expect(screen.getByRole('heading', { name: 'Completed, 35 tasks, folded' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Paused, 0 tasks, folded' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open Completed column' }));
    const cards = () => screen.getByRole('heading', { level: 2, name: /^Completed/ }).closest('section')!.querySelectorAll('article');
    expect(cards()).toHaveLength(20);
    // 28 January first; papers 1 and 29 share a day, so the last changed goes first.
    expect(cards()[0]).toHaveTextContent('Paper 28');
    // A search lifts the limit (FR-88-24).
    await userEvent.type(screen.getByRole('searchbox'), 'Paper');
    await waitFor(() => expect(cards()).toHaveLength(35));
    await userEvent.clear(screen.getByRole('searchbox'));
    await waitFor(() => expect(cards()).toHaveLength(20));
    await userEvent.click(screen.getByRole('button', { name: 'Show all (35)' }));
    expect(cards()).toHaveLength(35);
  });

  it('shows why a quick add or a bulk update failed', async () => {
    vi.mocked(taskApi.createTask).mockRejectedValue(new Error('Due date is required.'));
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue([
      { kind: 'TASK', id: 10, saved: false, code: 'CHANGED_ELSEWHERE', current: 'PAUSED' },
    ]);
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await userEvent.type(screen.getByPlaceholderText('New task title'), 'x');
    await userEvent.type(screen.getByLabelText(/^Due date/), '2027-03-01');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByText('Due date is required.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Search PubMed' }));
    await chooseInBar('Status', 'Waiting');
    const report = await screen.findByRole('dialog', { name: '0 of 1 changed' });
    expect(within(report).getByText(/Search PubMed: Changed elsewhere to Paused/)).toBeInTheDocument();
    await userEvent.click(within(report).getByText('Close', { selector: 'button' }));
    expect(screen.getByRole('checkbox', { name: 'Select Search PubMed' })).toBeChecked();
  });

  it('opens Get help from a Blocked task, on its card and in its actions (V39, D-39-2)', async () => {
    renderPage(<TasksBoardPage />, { auth: { user: ME } });
    await screen.findByText('Call the venue', { selector: 'td *, td' });
    await openActions('Search PubMed');
    expect(screen.queryByRole('menuitem', { name: 'Get help' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await openActions('Call the venue');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Get help' }));
    expect(within(screen.getByRole('dialog', { name: 'Get help' })).getByText('From task: Call the venue (No budget approved)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close get help' }));

    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const card = screen.getByText('Call the venue').closest('article') as HTMLElement;
    await userEvent.click(within(card).getByRole('button', { name: 'Get help' }));
    expect(screen.getByRole('dialog', { name: 'Get help' })).toBeInTheDocument();
  });

  describe('on a phone (V86)', () => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width:600px') || query.includes('max-width:599.95px') || query.includes('max-width: 599.95px') || query.includes('pointer: coarse'),
        media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(),
        addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
      }));
      vi.mocked(progressLogApi.createProgressLog).mockResolvedValue({} as never);
    });
    afterEach(() => vi.unstubAllGlobals());

    const cardOf = (title: string) => screen.getByRole('button', { name: title }).closest('article') as HTMLElement;

    it('shows one card per task: title, path, status chip, progress and due date (FR-86-01, FR-86-02)', async () => {
      renderPage(<TasksBoardPage />, { auth: { user: ME } });
      expect(await screen.findByRole('button', { name: 'Search PubMed' })).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      const card = cardOf('Search PubMed');
      expect(within(card).getByText(/Prepare one concept note › Search literature/)).toBeInTheDocument();
      expect(within(card).getByRole('button', { name: /^Status of Search PubMed: Not started/ })).toBeInTheDocument();
      expect(within(cardOf('Call the venue')).getByText('No budget approved')).toBeInTheDocument();
      expect(within(cardOf('Call the venue')).getByText(/Mentor/)).toBeInTheDocument();
      // The page head: Create task is a + on a phone, and today's top 3 is on Today only.
      expect(screen.getByRole('button', { name: 'Create task' })).toBeInTheDocument();
    });

    it('changes status from the chip, and asks for a reason before Blocked (FR-86-03)', async () => {
      renderPage(<TasksBoardPage />, { auth: { user: ME } });
      await screen.findByRole('button', { name: 'Search PubMed' });
      await userEvent.click(within(cardOf('Search PubMed')).getByRole('button', { name: /^Status of Search PubMed/ }));
      await userEvent.click(within(screen.getByRole('group', { name: 'Status' })).getByRole('button', { name: /In progress/ }));
      await waitFor(() => expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 10, 'IN_PROGRESS'));

      await userEvent.click(within(cardOf('Search Google Scholar')).getByRole('button', { name: /^Status of Search Google Scholar/ }));
      await userEvent.click(within(screen.getByRole('group', { name: 'Status' })).getByRole('button', { name: /Blocked/ }));
      await userEvent.type(screen.getByRole('textbox', { name: 'Blocker reason' }), 'No library card');
      await userEvent.click(screen.getByRole('button', { name: 'Mark as blocked' }));
      await waitFor(() => expect(taskApi.updateTask).toHaveBeenCalledWith('token', 11, expect.objectContaining({ status: 'BLOCKED', blockerReason: 'No library card' })));
    });

    it('saves progress from the sheet as a progress log (FR-86-03)', async () => {
      renderPage(<TasksBoardPage />, { auth: { user: ME } });
      await screen.findByRole('button', { name: 'Search PubMed' });
      await userEvent.click(within(cardOf('Search PubMed')).getByRole('button', { name: /^Status of Search PubMed/ }));
      await userEvent.click(within(screen.getByRole('group', { name: 'Progress' })).getByRole('button', { name: '50%' }));
      await waitFor(() => expect(progressLogApi.createProgressLog).toHaveBeenCalledWith('token',
        expect.objectContaining({ relatedTaskId: 10, progressPercentAfter: 50 })));
    });

    it('says why when blocking or progress fails to save', async () => {
      vi.mocked(taskApi.updateTask).mockRejectedValue(new Error('Blocking failed.'));
      vi.mocked(progressLogApi.createProgressLog).mockRejectedValue(new Error('Progress failed.'));
      renderPage(<TasksBoardPage />, { auth: { user: ME } });
      await screen.findByRole('button', { name: 'Search PubMed' });
      await userEvent.click(within(cardOf('Search PubMed')).getByRole('button', { name: /^Status of Search PubMed/ }));
      await userEvent.click(within(screen.getByRole('group', { name: 'Progress' })).getByRole('button', { name: '25%' }));
      expect(await screen.findByText('Progress failed.')).toBeInTheDocument();
      await userEvent.click(within(cardOf('Search PubMed')).getByRole('button', { name: /^Status of Search PubMed/ }));
      await userEvent.click(within(screen.getByRole('group', { name: 'Status' })).getByRole('button', { name: /Blocked/ }));
      await userEvent.type(screen.getByRole('textbox', { name: 'Blocker reason' }), 'Stuck');
      await userEvent.click(screen.getByRole('button', { name: 'Mark as blocked' }));
      expect(await screen.findByText('Blocking failed.')).toBeInTheDocument();
    });
  });
});
