import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as archiveApi from '../../api/archiveApi';
import * as checklistApi from '../../api/checklistApi';
import * as cohortApi from '../../api/cohortApi';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as obstacleApi from '../../api/obstacleApi';
import * as stepApi from '../../api/stepApi';
import * as storyApi from '../../api/storyApi';
import * as taskApi from '../../api/taskApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { mockArchiveApi } from '../../test/archive';
import { answerEmptyLists } from '../../test/apiMocks';
import { aDream, aGoal, anObstacle, aStep, aTask } from '../../test/builders';
import { currentLocation, renderPage } from '../../test/render';
import { RecordDetailPage } from '../../pages/RecordDetailPage';
import { usePlanRecordDrawer } from '../record-detail/usePlanRecordDrawer';
import { announceRecordsChanged } from './recordsChanged';

vi.mock('../../api/archiveApi');
vi.mock('../../api/checklistApi');
vi.mock('../../api/cohortApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/obstacleApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/storyApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/visionAreaApi');
vi.mock('../../api/apiClient', async (original) => ({
  ...(await original<typeof import('../../api/apiClient')>()),
  fetchAllPages: vi.fn().mockResolvedValue([]),
}));

/** A page with rows and the drawer over it. */
function Page() {
  return <>{usePlanRecordDrawer().drawer}</>;
}

/** V115 phase 3: going from record to record (FR-115-15 to FR-115-20, FR-115-24, NFR-115-03). */
describe('the way on from a record (V115)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mockArchiveApi();
    answerEmptyLists([archiveApi, cohortApi, dreamApi, goalApi, obstacleApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(checklistApi.getChecklist).mockResolvedValue({ items: [] } as never);
    vi.mocked(taskApi.getTaskActivity).mockResolvedValue({ progress: [], history: [] });
    const dream = aDream({ id: 2, title: 'Own a home' });
    const goals = [aGoal({ id: 3, code: 'G-003', dreamId: 2, title: 'Save a deposit' })];
    const steps = [aStep({ id: 4, code: 'S-004', goalId: 3, title: 'Compare loans' })];
    const tasks = [
      aTask({ id: 7, code: 'T-007', stepId: 4, title: 'Sign the papers', sortOrder: 2 }),
      aTask({ id: 5, code: 'T-005', stepId: 4, title: 'Call the bank', sortOrder: 0 }),
      aTask({ id: 6, code: 'T-006', stepId: 4, title: 'Read the offer', sortOrder: 1 }),
      aTask({ id: 8, code: 'T-008', stepId: 4, title: 'An archived one', archived: true }),
    ];
    const obstacle = anObstacle({
      id: 9, title: 'No papers yet', relatedDreamId: 2, relatedGoalId: 3, relatedStepId: 4, relatedTaskId: 5,
    });
    vi.mocked(dreamApi.listDreams).mockResolvedValue([dream]);
    vi.mocked(goalApi.listGoals).mockResolvedValue(goals);
    vi.mocked(stepApi.listSteps).mockResolvedValue(steps);
    vi.mocked(taskApi.listTasks).mockResolvedValue(tasks);
    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([obstacle]);
    vi.mocked(obstacleApi.getObstacle).mockResolvedValue(obstacle);
    vi.mocked(dreamApi.getDream).mockResolvedValue(dream);
    vi.mocked(goalApi.getGoal).mockResolvedValue(goals[0]);
    vi.mocked(stepApi.getStep).mockResolvedValue(steps[0]);
    vi.mocked(taskApi.getTask).mockResolvedValue(tasks[1]);
    vi.mocked(storyApi.getStory).mockResolvedValue({
      kind: 'obstacle', id: 9, obstacles: [], helpers: [], partners: [], messages: [], contacts: [], actions: [],
    });
  });

  const openTask = (id: number) => renderPage(<Page />, { route: `/goals?open=${id}&openKind=task` });
  const title = (name: string) => screen.findByRole('heading', { level: 1, name: new RegExp(name) });
  const editTitle = async (name: string) => expect(await screen.findByRole('button', { name: /^Edit Title/ })).toHaveTextContent(name);

  it('goes through the tasks of a step in their order, without reading the plan again (AC-115-07)', async () => {
    const user = userEvent.setup();
    openTask(5);
    await editTitle('Call the bank');
    expect(screen.getByText('Task 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next: Read the offer' }));
    await editTitle('Read the offer');
    expect(screen.getByText('Task 2 of 3')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleDescription('Task 2 of 3');
    await user.click(screen.getByRole('button', { name: 'Next: Sign the papers' }));
    await editTitle('Sign the papers');
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(taskApi.listTasks).toHaveBeenCalledTimes(1);
    expect(taskApi.getTaskActivity).toHaveBeenLastCalledWith('token', 7);
    await user.click(screen.getByRole('button', { name: 'Back to T-006' }));
    await editTitle('Read the offer');
  });

  it('reads the plan again after a change', async () => {
    openTask(5);
    await editTitle('Call the bank');
    announceRecordsChanged();
    await waitFor(() => expect(taskApi.listTasks).toHaveBeenCalledTimes(2));
  });

  it('keeps a text that is not saved when the person goes on, and offers it again (AC-115-14)', async () => {
    const user = userEvent.setup();
    openTask(5);
    await user.type(await screen.findByRole('textbox', { name: 'Description' }), 'Ask about the rate');
    await user.type(screen.getByRole('textbox', { name: 'New checklist item' }), 'Bring the ID');
    await user.click(screen.getByRole('button', { name: 'Next: Read the offer' }));
    await editTitle('Read the offer');
    expect(screen.getByText('The changes to T-005 are not saved yet. Open it again to go on.')).toBeInTheDocument();
    expect(screen.getByText('All changes saved')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous: Call the bank' }));
    expect(await screen.findByText('Unsaved changes')).toBeInTheDocument();
    expect(await screen.findByRole('textbox', { name: 'New checklist item' })).toHaveValue('Bring the ID');
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Ask about the rate');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(taskApi.updateTask).toHaveBeenCalledWith('token', 5, expect.objectContaining({ description: 'Ask about the rate' })));
  });

  it('asks before it closes with changes, and forgets them when they are discarded (V135)', async () => {
    const user = userEvent.setup();
    openTask(5);
    await user.type(await screen.findByRole('textbox', { name: 'Description' }), 'x');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'Discard your changes?' })).getByRole('button', { name: 'Keep editing' }));
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('x');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(await screen.findByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Description' })).not.toBeInTheDocument());
    expect(taskApi.updateTask).not.toHaveBeenCalled();
    expect(sessionStorage).toHaveLength(0);
  });

  it('shows the record on the map (FR-115-17)', async () => {
    const user = userEvent.setup();
    openTask(5);
    const link = await screen.findByRole('link', { name: 'Show on the map' });
    expect(link).toHaveAttribute('href', '/dreams/2?show=task-5');
    await user.click(link);
    expect(currentLocation()).toBe('/dreams/2?show=task-5');
  });

  it('goes to the next page from the page of a record', async () => {
    const user = userEvent.setup();
    renderPage(<RecordDetailPage kind="task" />, { route: '/tasks/5', path: '/tasks/:recordId' });
    await user.click(await screen.findByRole('button', { name: 'Next: Read the offer' }));
    expect(currentLocation()).toBe('/tasks/6');
    await editTitle('Read the offer');
    expect(taskApi.listTasks).toHaveBeenCalledTimes(1);
  });

  it('shows an obstacle of a task once, and leads from it to what it stands on (AC-115-09, FR-115-20, FR-115-24)', async () => {
    const user = userEvent.setup();
    openTask(5);
    const links = await screen.findAllByRole('link', { name: 'No papers yet' });
    expect(links).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /^Obstacles/ })).not.toBeInTheDocument();
    await user.click(links[0]);
    await title('No papers yet');
    const drawer = screen.getByRole('dialog');
    expect(await within(drawer).findByRole('link', { name: 'Compare loans' })).toHaveAttribute('href', '/steps/4');
    expect(within(drawer).getByRole('link', { name: 'Own a home' })).toHaveAttribute('href', '/dreams/2?edit=dream');
    await user.click(within(drawer).getByRole('link', { name: 'Save a deposit' }));
    await editTitle('Save a deposit');
    expect(screen.getByRole('button', { name: 'Back to No papers yet' })).toBeInTheDocument();
  });
});
