import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as idealPartnerProfileApi from '../api/idealPartnerProfileApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { mockArchiveApi } from '../test/archive';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aStep, aTask, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import { TasksBoardPage } from './TasksBoardPage';

vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/idealPartnerProfileApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const ME = { id: 1, fullName: 'Sok Dara', email: 'dara@example.com', role: 'USER' };
const first = aTask({ id: 10, code: 'T-010', stepId: 1, title: 'Search PubMed', owner: 'Sok Dara', dueDate: '2099-01-31' });
const second = aTask({ id: 11, code: 'T-011', stepId: 2, title: 'Save articles', owner: 'Sok Dara', dueDate: '2099-02-01' });
const other = aTask({ id: 12, code: 'T-012', stepId: 3, title: 'Call the venue', owner: 'Mentor', dueDate: '2099-03-01' });

async function show(tasks = [first, second, other], view?: 'board') {
  vi.mocked(taskApi.listTasks).mockResolvedValue(tasks);
  if (view) localStorage.setItem('vms-view-tasks', JSON.stringify(view));
  renderPage(<TasksBoardPage />, { auth: { user: ME } });
  await screen.findByRole('button', { name: tasks[0].title });
}

const statusOfForm = async () => {
  const dialog = await screen.findByRole('dialog');
  const more = within(dialog).getByRole('button', { name: /^More details/ });
  if (more.getAttribute('aria-expanded') !== 'true') await userEvent.click(more);
  return { dialog, status: within(dialog).getByRole('combobox', { name: 'Status' }) };
};

describe('Tasks board and list (BRD V144)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, idealPartnerProfileApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([
      aStep({ id: 1, goalId: 1, title: 'Search literature' }), aStep({ id: 2, goalId: 1, title: 'Read' }), aStep({ id: 3, goalId: 2, title: 'Book a venue' }),
    ]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 1, dreamId: 1, title: 'Concept note' }), aGoal({ id: 2, dreamId: 1, title: 'Workshop' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, visionAreaId: 1, title: 'Researcher' })]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(taskApi.createTask).mockResolvedValue(first);
  });

  it('offers quick create on every column but Completed (FR-144-09, D-144-6)', async () => {
    localStorage.setItem('vms-board-folded-tasks', '[]');
    await show(undefined, 'board');
    for (const column of ['Not started', 'In progress', 'Waiting', 'Blocked', 'Paused']) {
      expect(screen.getByRole('button', { name: `Create task in ${column}` })).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: 'Create task in Completed' })).not.toBeInTheDocument();
  });

  it('opens the form with the status of the column, and forgets it when closed (FR-144-09)', async () => {
    await show(undefined, 'board');
    await userEvent.click(screen.getByRole('button', { name: 'Create task in Waiting' }));
    let form = await statusOfForm();
    expect(form.status).toHaveTextContent('Waiting');
    await userEvent.click(within(form.dialog).getByRole('button', { name: 'Cancel' }));
    expect(taskApi.createTask).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    form = await statusOfForm();
    expect(form.status).toHaveTextContent('Not started');
  });

  it('saves with that status, and asks for the reason in Blocked (FR-144-09, AC-144-04)', async () => {
    await show(undefined, 'board');
    await userEvent.click(screen.getByRole('button', { name: /^Drop tasks here\. Create task in Blocked$/ }));
    const { dialog } = await statusOfForm();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Title/ }), 'Buy a licence');
    await userEvent.type(within(dialog).getByLabelText(/^Due Date/), '2099-02-15');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Create task' }).at(-1)!);
    expect(taskApi.createTask).not.toHaveBeenCalled();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Blocker Reason/ }), 'No budget');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Create task' }).at(-1)!);
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({ status: 'BLOCKED', blockerReason: 'No budget' }), expect.any(String)));
  });

  it('has a view button on a card and on a row (FR-144-16, FR-144-23)', async () => {
    await show([first]);
    expect(screen.getByRole('button', { name: 'View task' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    expect(within(screen.getByRole('article')).getByRole('button', { name: 'View task' })).toBeInTheDocument();
  });

  it('shows a shared path once above the table, and each row its step (FR-144-22)', async () => {
    await show([first, second]);
    const shared = document.querySelector('.table-shared') as HTMLElement;
    expect(within(shared).getByRole('link', { name: 'Concept note' })).toBeInTheDocument();
    const row = screen.getByRole('button', { name: 'Search PubMed' }).closest('tr') as HTMLElement;
    expect(within(row).getByRole('link', { name: 'Search literature' })).toBeInTheDocument();
    expect(within(row).queryByRole('link', { name: 'Concept note' })).not.toBeInTheDocument();
  });

  it('keeps the full path on each row when the rows differ (FR-144-22)', async () => {
    await show([first, other]);
    expect(document.querySelector('.table-shared')).toBeNull();
    const row = screen.getByRole('button', { name: 'Call the venue' }).closest('tr') as HTMLElement;
    expect(within(row).getByRole('link', { name: 'Workshop' })).toBeInTheDocument();
  });

  it('keeps the chosen density on this device (FR-144-27)', async () => {
    await show();
    const card = () => document.querySelector('.planning-list-card')!;
    expect(card().className).not.toMatch(/planning-list-card--/);
    await userEvent.click(screen.getByRole('button', { name: 'Columns' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Compact' }));
    expect(card()).toHaveClass('planning-list-card--compact');
    expect(localStorage.getItem('vms-density-tasks')).toBe('"compact"');
  });

  it('gives its own colours to Modern only (D-144-2)', async () => {
    await show();
    expect(document.documentElement.dataset.planningLook).toBe('on');
  });
});
