import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expectErrorInDialog } from '../../test/dialogErrors';
import * as cohortApi from '../../api/cohortApi';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as obstacleApi from '../../api/obstacleApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { answerEmptyLists } from '../../test/apiMocks';
import { aDream, aGoal, aStep, aTask, aVisionArea } from '../../test/builders';
import { renderPage } from '../../test/render';
import { RecordDetail, type RecordKind } from './RecordDetail';

vi.mock('../../api/cohortApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/obstacleApi');
vi.mock('../../api/progressLogApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/visionAreaApi');
vi.mock('../../api/apiClient', async (original) => ({
  ...(await original<typeof import('../../api/apiClient')>()),
  fetchAllPages: vi.fn().mockResolvedValue([]),
}));

/**
 * BRD 47 (A-02, FR-47-12): the Tree edits goals, steps and tasks in this
 * drawer, so the fields its own forms had are here too.
 */
describe('RecordDetail: the fields the Tree\'s forms had (BRD 47, A-02)', () => {
  const goal = aGoal({ id: 3, code: 'G-003', dreamId: 2, title: 'Prepare one concept note', letterRank: 'B', moonshot: true,
    moonshotVision: 'A study the ministry adopts' });
  const step = aStep({ id: 4, code: 'S-004', goalId: 3, title: 'Search literature', owner: 'Sok', gapKind: 'SKILL',
    resources: 'A librarian who knows PubMed' });
  const task = aTask({ id: 5, code: 'T-005', stepId: 4, title: 'Search PubMed', status: 'BLOCKED', blockerReason: 'No access',
    blockedCount: 1, energyDemand: 'NEUTRAL' });

  beforeEach(() => {
    vi.clearAllMocks();
    answerEmptyLists([cohortApi, dreamApi, goalApi, obstacleApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 2, visionAreaId: 1 })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([goal]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([step]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([task]);
    vi.mocked(taskApi.getTaskActivity).mockResolvedValue({ progress: [], history: [] });
    vi.mocked(taskApi.updateTask).mockImplementation(async (_token, id, request) => aTask({ id, ...request }));
    vi.mocked(taskApi.updateTaskStatus).mockImplementation(async (_token, id, status) => aTask({ id, status: status as never }));
    vi.mocked(stepApi.updateStep).mockImplementation(async (_token, id) => aStep({ id }));
    vi.mocked(goalApi.updateGoal).mockImplementation(async (_token, id) => aGoal({ id }));
  });

  const open = (kind: RecordKind, id: number) =>
    renderPage(<RecordDetail kind={kind} id={id} token="token" userName="Test Participant" variant="drawer" onClose={vi.fn()} />);

  it('edits a goal\'s rank, moonshot and date scheduling', async () => {
    const user = userEvent.setup();
    open('goal', 3);
    const rank = await screen.findByRole('textbox', { name: 'Rank' });
    expect(rank).toHaveValue('B');
    await user.clear(rank);
    await user.type(rank, 'a');
    await user.tab();
    await waitFor(() => expect(goalApi.updateGoal).toHaveBeenCalledWith('token', 3, expect.objectContaining({ letterRank: 'A' })));

    expect(screen.getByRole('button', { name: 'Edit Moonshot vision' })).toHaveTextContent('A study the ministry adopts');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Target date scheduling' }), 'TOP_DOWN_FIXED');
    await waitFor(() => expect(goalApi.updateGoal).toHaveBeenCalledWith('token', 3, expect.objectContaining({ scheduleMode: 'TOP_DOWN_FIXED' })));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Moonshot goal' }), 'no');
    await waitFor(() => expect(goalApi.updateGoal).toHaveBeenCalledWith('token', 3, expect.objectContaining({ moonshot: false })));
  });

  it('edits a step\'s owner, kind of gap and what is missing, keeping the gap on other saves', async () => {
    const user = userEvent.setup();
    open('step', 4);
    const owner = await screen.findByRole('textbox', { name: 'Owner' });
    expect(owner).toHaveValue('Sok');
    expect(screen.getByText(/^Suggested helper:/)).toBeInTheDocument();
    await user.clear(owner);
    await user.type(owner, 'Dara');
    await user.tab();
    await waitFor(() => expect(stepApi.updateStep).toHaveBeenCalledWith('token', 4, expect.objectContaining({ owner: 'Dara', gapKind: 'SKILL' })));

    await user.selectOptions(screen.getByRole('combobox', { name: 'Kind of gap' }), '');
    await waitFor(() => expect(stepApi.updateStep).toHaveBeenCalledWith('token', 4, expect.objectContaining({ gapKind: '' })));
    expect(screen.getByRole('button', { name: 'Edit What is missing, and who or what could supply it?' }))
      .toHaveTextContent('A librarian who knows PubMed');
  });

  it('edits a task\'s rank and energy', async () => {
    const user = userEvent.setup();
    open('task', 5);
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Energy' }), 'DRAIN');
    await waitFor(() => expect(taskApi.updateTask).toHaveBeenCalledWith('token', 5, expect.objectContaining({ energyDemand: 'DRAIN' })));
    const rank = screen.getByRole('textbox', { name: 'Rank' });
    await user.type(rank, 'c');
    await user.tab();
    await waitFor(() => expect(taskApi.updateTask).toHaveBeenCalledWith('token', 5, expect.objectContaining({ letterRank: 'C' })));
  });

  it('asks what changed when a task leaves Blocked, and sends it with the status (BL-FR-27)', async () => {
    const user = userEvent.setup();
    open('task', 5);
    await user.click(await screen.findByRole('button', { name: /^Status: Blocked/ }));
    await user.click(screen.getByRole('menuitem', { name: 'In progress' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByRole('textbox'), 'The library gave me a card');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 5, 'IN_PROGRESS', 'The library gave me a card'));
  });

  it('keeps the task Blocked and says why when leaving Blocked fails, and Close leaves it alone', async () => {
    const user = userEvent.setup();
    vi.mocked(taskApi.updateTaskStatus).mockRejectedValueOnce(new Error('The server is busy.'));
    open('task', 5);
    await user.click(await screen.findByRole('button', { name: /^Status: Blocked/ }));
    await user.click(screen.getByRole('menuitem', { name: 'In progress' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Skip' }));
    // V94: said in the dialog, which stays open.
    const dialog = await expectErrorInDialog('The server is busy.');
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 5, 'IN_PROGRESS');
    await user.click(dialog.getByRole('button', { name: /close/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /^Status: Blocked/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Waiting' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /close/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(taskApi.updateTaskStatus).toHaveBeenCalledTimes(1);
  });

  it('completes a task from the drawer', async () => {
    const user = userEvent.setup();
    vi.mocked(taskApi.listTasks).mockResolvedValue([aTask({ ...task, status: 'IN_PROGRESS', blockerReason: undefined })]);
    open('task', 5);
    await user.click(await screen.findByRole('button', { name: /^Status: In progress/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Completed' }));
    await waitFor(() => expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 5, 'COMPLETED'));
    expect(await screen.findByText('Status changed to Completed.')).toBeInTheDocument();
  });

  it('offers Break into smaller tasks for a stuck task, and saves or cancels it', async () => {
    const user = userEvent.setup();
    vi.mocked(taskApi.splitTask).mockResolvedValue({} as never);
    open('task', 5);
    await user.click(await screen.findByRole('button', { name: 'More actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Break into smaller tasks' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'More actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Break into smaller tasks' }));
    const again = await screen.findByRole('dialog');
    for (const [index, title] of ['Open PubMed', 'Pick search words', 'Save results'].entries()) {
      await user.type(within(again).getByRole('textbox', { name: `Smaller task ${index + 1}` }), title);
    }
    await user.click(within(again).getByRole('button', { name: 'Save smaller tasks' }));
    await waitFor(() => expect(taskApi.splitTask).toHaveBeenCalledWith('token', 5, expect.objectContaining({ originalOutcome: 'KEEP' })));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
