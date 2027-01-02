import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as cohortApi from '../../api/cohortApi';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as obstacleApi from '../../api/obstacleApi';
import * as planCommentApi from '../../api/planCommentApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { answerEmptyLists } from '../../test/apiMocks';
import { aDream, aGoal, aStep, aVisionArea } from '../../test/builders';
import { renderPage } from '../../test/render';
import { RecordDetail, type RecordKind } from './RecordDetail';

vi.mock('../../api/cohortApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/obstacleApi');
vi.mock('../../api/planCommentApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/visionAreaApi');
vi.mock('../../api/apiClient', async (original) => ({
  ...(await original<typeof import('../../api/apiClient')>()),
  fetchAllPages: vi.fn().mockResolvedValue([]),
}));

/** BRD 138: a person's own comments on goals and steps. */
describe('comments on goals and steps (V138)', () => {
  const onStep = { id: 9, place: 'STEP' as const, recordId: 4, body: 'The first bank was closed', archived: false, createdAt: '2026-12-28T08:00:00Z' };

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    answerEmptyLists([cohortApi, dreamApi, goalApi, obstacleApi, planCommentApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Home' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 2, visionAreaId: 1, title: 'Own a home' })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 3, dreamId: 2, title: 'Save a deposit' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 4, goalId: 3, title: 'Compare loans' })]);
    vi.mocked(planCommentApi.createPlanComment).mockResolvedValue(onStep);
    vi.mocked(planCommentApi.archivePlanComment).mockResolvedValue(undefined);
    vi.mocked(planCommentApi.restorePlanComment).mockResolvedValue(onStep);
  });

  const open = async (kind: RecordKind, id: number, readOnly = false) => {
    const user = userEvent.setup();
    renderPage(<RecordDetail kind={kind} id={id} token="token" userName="Test Participant" variant="drawer" onClose={vi.fn()} readOnly={readOnly} />);
    await screen.findByRole('tab', { name: 'Comments' });
    return user;
  };

  it.each([['goal', 3, 'GOAL'], ['step', 4, 'STEP']] as const)('adds a comment to a %s and shows it', async (kind, id, place) => {
    const user = await open(kind, id);
    expect(screen.getByText('Only you see your comments.')).toBeInTheDocument();
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([{ ...onStep, place, recordId: id }]);
    await user.type(screen.getByRole('textbox', { name: 'New comment' }), ' The first bank was closed ');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));
    expect(planCommentApi.createPlanComment).toHaveBeenCalledWith('token', { place, recordId: id, body: 'The first bank was closed' });
    expect(await screen.findByText('The first bank was closed', { selector: 'span' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'New comment' })).toHaveValue(''));
    await user.click(screen.getByRole('tab', { name: 'Comments' }));
    expect(screen.getByText('The first bank was closed', { selector: 'span' })).toBeInTheDocument();
  });

  it('keeps what was typed when the comment could not be saved', async () => {
    vi.mocked(planCommentApi.createPlanComment).mockRejectedValue(new Error('The server is busy.'));
    const user = await open('step', 4);
    await user.type(screen.getByRole('textbox', { name: 'New comment' }), 'Call again');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));
    expect(await screen.findByText('The server is busy.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'New comment' })).toHaveValue('Call again');
  });

  it('removes a comment, and Undo brings it back', async () => {
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([onStep]);
    const user = await open('step', 4);
    await screen.findByText(onStep.body);
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([]);
    await user.click(screen.getByRole('button', { name: 'Remove comment' }));
    expect(planCommentApi.archivePlanComment).toHaveBeenCalledWith('token', 9);
    await waitFor(() => expect(screen.queryByText(onStep.body)).not.toBeInTheDocument());
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([onStep]);
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(planCommentApi.restorePlanComment).toHaveBeenCalledWith('token', 9);
    expect(await screen.findByText(onStep.body)).toBeInTheDocument();
  });

  it('says why a comment could not be removed, and keeps it', async () => {
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([onStep]);
    vi.mocked(planCommentApi.archivePlanComment).mockRejectedValue(new Error('The server is busy.'));
    const user = await open('step', 4);
    await user.click(await screen.findByRole('button', { name: 'Remove comment' }));
    expect(await screen.findByText('The server is busy.')).toBeInTheDocument();
    expect(screen.getByText(onStep.body)).toBeInTheDocument();
  });

  it('does not ask for them, or offer to write one, in a view to look only', async () => {
    await open('goal', 3, true);
    expect(planCommentApi.listPlanComments).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox', { name: 'New comment' })).not.toBeInTheDocument();
  });
});
