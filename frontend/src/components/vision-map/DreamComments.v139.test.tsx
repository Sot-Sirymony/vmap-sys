import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as cohortApi from '../../api/cohortApi';
import * as dreamApi from '../../api/dreamApi';
import * as planCommentApi from '../../api/planCommentApi';
import { answerEmptyLists } from '../../test/apiMocks';
import { aDream } from '../../test/builders';
import { renderPage } from '../../test/render';
import { DreamEditDialog } from './DreamEditDialog';

vi.mock('../../api/cohortApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/planCommentApi');

/** BRD 139: a person's own comments on a dream, in the window in which it is changed. */
describe('comments on a dream (V139)', () => {
  const mine = { id: 9, place: 'DREAM' as const, recordId: 2, body: 'Start with the deposit', archived: false, createdAt: '2026-12-28T08:00:00Z' };
  const fromCoach = { id: 5, coachName: 'Dara', targetType: 'DREAM', targetId: 2, body: 'Which town?', createdAt: '2026-12-29T08:00:00Z' };

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    answerEmptyLists([cohortApi, planCommentApi]);
    vi.mocked(planCommentApi.createPlanComment).mockResolvedValue(mine);
    vi.mocked(planCommentApi.archivePlanComment).mockResolvedValue(undefined);
    vi.mocked(planCommentApi.restorePlanComment).mockResolvedValue(mine);
  });

  const open = (archived = false) => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPage(<DreamEditDialog token="token" dream={aDream({ id: 2, title: 'Own a home', archived })} onClose={onClose} onSaved={vi.fn()} />);
    return { user, onClose, part: within(screen.getByRole('region', { name: 'Comments' })) };
  };

  it('adds a comment at once, without saving or closing the dream', async () => {
    const { user, onClose, part } = open();
    expect(await part.findByText('Nothing here yet.')).toBeInTheDocument();
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([mine]);
    await user.type(part.getByRole('textbox', { name: 'New comment' }), ' Start with the deposit ');
    await user.click(part.getByRole('button', { name: 'Add comment' }));
    expect(planCommentApi.createPlanComment).toHaveBeenCalledWith('token', { place: 'DREAM', recordId: 2, body: 'Start with the deposit' });
    expect(await part.findByText('Start with the deposit', { selector: 'span' })).toBeInTheDocument();
    await waitFor(() => expect(part.getByRole('textbox', { name: 'New comment' })).toHaveValue(''));
    expect(dreamApi.updateDream).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows the coach's comments on this dream among them, newest first, and only one's own can be removed", async () => {
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([mine]);
    vi.mocked(cohortApi.listMyCoachComments).mockResolvedValue([fromCoach, { ...fromCoach, id: 6, targetId: 3, body: 'On another dream' }] as never);
    const { part } = open();
    await part.findByText('Which town?');
    await part.findByText('Start with the deposit');
    const [first, second] = part.getAllByRole('listitem');
    expect(first).toHaveTextContent('Dara');
    expect(second).toHaveTextContent('You');
    expect(within(first).queryByRole('button')).not.toBeInTheDocument();
    expect(within(second).getByRole('button', { name: 'Remove comment' })).toBeInTheDocument();
    expect(part.queryByText('On another dream')).not.toBeInTheDocument();
  });

  it('removes a comment, and Undo brings it back', async () => {
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([mine]);
    const { user, part } = open();
    await part.findByText(mine.body);
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([]);
    await user.click(part.getByRole('button', { name: 'Remove comment' }));
    await waitFor(() => expect(part.queryByText(mine.body)).not.toBeInTheDocument());
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([mine]);
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(planCommentApi.restorePlanComment).toHaveBeenCalledWith('token', 9);
    expect(await part.findByText(mine.body)).toBeInTheDocument();
  });

  it('takes no comment on an archived dream', async () => {
    vi.mocked(planCommentApi.listPlanComments).mockResolvedValue([mine]);
    const { part } = open(true);
    await part.findByText(mine.body);
    expect(part.queryByRole('button', { name: 'Remove comment' })).not.toBeInTheDocument();
    expect(part.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
