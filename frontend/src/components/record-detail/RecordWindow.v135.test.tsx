import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as cohortApi from '../../api/cohortApi';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as obstacleApi from '../../api/obstacleApi';
import * as progressLogApi from '../../api/progressLogApi';
import * as recordChangeApi from '../../api/recordChangeApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { answerEmptyLists } from '../../test/apiMocks';
import { aDream, aGoal, aStep, aTask, aVisionArea } from '../../test/builders';
import { renderPage } from '../../test/render';
import * as download from '../../utils/saveBlob';
import { RecordDetail, type RecordKind } from './RecordDetail';

vi.mock('../../api/cohortApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/obstacleApi');
vi.mock('../../api/progressLogApi');
vi.mock('../../api/recordChangeApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/visionAreaApi');
vi.mock('../../utils/saveBlob');
vi.mock('../../api/apiClient', async (original) => ({
  ...(await original<typeof import('../../api/apiClient')>()),
  fetchAllPages: vi.fn().mockResolvedValue([]),
}));

/** BRD 135: one window for a goal, step and task, with Save changes at its foot. */
describe('the window of a record (V135)', () => {
  const task = aTask({ id: 5, code: 'T-005', stepId: 4, title: 'Search PubMed', owner: 'Sok', status: 'IN_PROGRESS', progressPercent: 40, dueDate: '2027-01-10' });
  const onClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    answerEmptyLists([cohortApi, dreamApi, goalApi, obstacleApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 2, visionAreaId: 1, title: 'Become a researcher' })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 3, dreamId: 2, title: 'Prepare one concept note' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 4, goalId: 3, title: 'Search literature', gapKind: 'DECISION' })]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([task]);
    vi.mocked(taskApi.getTaskActivity).mockResolvedValue({ progress: [], history: [] });
    vi.mocked(taskApi.updateTask).mockResolvedValue(task);
    vi.mocked(progressLogApi.createProgressLog).mockResolvedValue({} as never);
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue([{ saved: true } as never]);
  });

  const open = async (kind: RecordKind = 'task', id = 5) => {
    const user = userEvent.setup();
    renderPage(<RecordDetail kind={kind} id={id} token="token" userName="Test Participant" variant="drawer" onClose={onClose} />);
    await screen.findByRole('button', { name: /^Edit Title/ });
    return user;
  };
  const save = () => screen.getByRole('button', { name: 'Save changes' });
  const menu = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await user.click(screen.getByRole('button', { name: 'More actions' }));
    await user.click(screen.getByRole('menuitem', { name }));
  };

  it('sends the fields together and the progress last, and Undo puts all of it back', async () => {
    const user = await open();
    expect(save()).toBeDisabled();
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Use three search words ');
    fireEvent.change(screen.getByRole('slider', { name: 'Progress %' }), { target: { value: '60' } });
    expect(taskApi.updateTask).not.toHaveBeenCalled();
    await user.click(save());
    expect(await screen.findByText('Changes saved.')).toBeInTheDocument();
    expect(taskApi.updateTask).toHaveBeenCalledWith('token', 5, expect.objectContaining({ description: 'Use three search words' }));
    expect(progressLogApi.createProgressLog).toHaveBeenCalledWith('token', { relatedTaskId: 5, progressPercentBefore: 40, progressPercentAfter: 60 });
    expect(vi.mocked(taskApi.updateTask).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(progressLogApi.createProgressLog).mock.invocationCallOrder[0]);
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(taskApi.updateTask).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(progressLogApi.createProgressLog).toHaveBeenLastCalledWith('token', expect.objectContaining({ progressPercentAfter: 40 })));
  });

  it('says why Undo was refused', async () => {
    const user = await open();
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'x');
    await user.click(save());
    vi.mocked(taskApi.updateTask).mockRejectedValueOnce(new Error('The server is busy.'));
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('The server is busy.')).toBeInTheDocument();
  });

  it('keeps what was typed when the save is refused, and says why in the footer', async () => {
    vi.mocked(taskApi.updateTask).mockRejectedValueOnce(new Error('The server is busy.'));
    const user = await open();
    await user.type(screen.getByRole('textbox', { name: 'Next action' }), 'Ask for a card');
    await user.click(save());
    expect(await screen.findByRole('alert')).toHaveTextContent('The server is busy.');
    expect(screen.getByRole('textbox', { name: 'Next action' })).toHaveValue('Ask for a card');
    await user.click(save());
    expect(await screen.findByText('Changes saved.')).toBeInTheDocument();
  });

  it('sends nothing while a date is wrong, and shows the field', async () => {
    const user = await open();
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'x');
    const date = screen.getByLabelText('Start date');
    fireEvent.change(date, { target: { value: '0202-01-01' } });
    fireEvent.blur(date);
    await user.click(save());
    expect(date).toHaveFocus();
    expect(taskApi.updateTask).not.toHaveBeenCalled();
  });

  it('closes at once with nothing to save, and asks when there is (Cancel)', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'x');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    const question = await screen.findByRole('dialog', { name: 'Discard your changes?' });
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(within(question).getByRole('button', { name: 'Discard changes' }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(sessionStorage).toHaveLength(0);
  });

  it('adds a note to a task without changing its progress', async () => {
    const user = await open();
    expect(screen.getByRole('button', { name: 'Add note' })).toBeDisabled();
    await user.type(screen.getByRole('textbox', { name: 'New note' }), 'The library is closed on Friday');
    await user.click(screen.getByRole('button', { name: 'Add note' }));
    expect(progressLogApi.createProgressLog).toHaveBeenCalledWith('token',
      { relatedTaskId: 5, progressPercentBefore: 40, progressPercentAfter: 40, note: 'The library is closed on Friday' });
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'New note' })).toHaveValue(''));
    expect(taskApi.getTaskActivity).toHaveBeenCalledTimes(2);
  });

  it('has a view to look only, and goes back to editing', async () => {
    const user = await open();
    await menu(user, 'Read-only view');
    expect(screen.queryByRole('button', { name: /^Edit Title/ })).not.toBeInTheDocument();
    expect(save()).toBeDisabled();
    expect(screen.queryByRole('textbox', { name: 'New note' })).not.toBeInTheDocument();
    await menu(user, 'Edit again');
    expect(screen.getByRole('button', { name: /^Edit Title/ })).toBeInTheDocument();
  });

  it('copies the details as text, and exports them as JSON without ids', async () => {
    const user = await open();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await menu(user, 'Copy details');
    expect(await screen.findByText('Details copied.')).toBeInTheDocument();
    expect(write.mock.calls[0][0]).toContain('T-005 Search PubMed\nCareer / Become a researcher / Prepare one concept note');
    expect(write.mock.calls[0][0]).toContain('Due date: 2027-01-10');
    write.mockRejectedValue(new Error('no'));
    await menu(user, 'Copy details');
    expect(await screen.findByText('Could not copy.')).toBeInTheDocument();
    await menu(user, 'Export as JSON');
    const [blob] = vi.mocked(download.saveBlob).mock.calls[0];
    const text = await new Promise<string>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result));
      reader.readAsText(blob as Blob);
    });
    const sheet = JSON.parse(text) as Record<string, unknown>;
    expect(sheet).toMatchObject({ kind: 'task', code: 'T-005', owner: 'Sok', progressPercent: 40, dueDate: '2027-01-10' });
    expect(sheet).not.toHaveProperty('id');
  });

  it('says what a step still needs, and leads to the fields about it', async () => {
    const user = await open('step', 4);
    expect(screen.getByText('Decision needed')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Support needed/ }));
    expect(screen.queryByRole('combobox', { name: 'Kind of gap' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review gap' }));
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Kind of gap' })).toHaveFocus());
  });
});
