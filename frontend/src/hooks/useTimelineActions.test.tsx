import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as archiveApi from '../api/archiveApi';
import { mockArchiveApi } from '../test/archive';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import { Button } from '../components/common/Button';
import { aGoal, aStep, aTask } from '../test/builders';
import { expectErrorInDialog } from '../test/dialogErrors';
import { renderPage } from '../test/render';
import { useTimelineActions, type TimelineActionTarget } from './useTimelineActions';

vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');

const steps = [aStep({ id: 20, goalId: 10, sequenceNumber: 1 }), aStep({ id: 21, goalId: 10, sequenceNumber: 4 })];
const dream: TimelineActionTarget = { kind: 'dream', id: 1, dreamId: 1, title: 'Become a researcher' };
const goal: TimelineActionTarget = { kind: 'goal', id: 10, dreamId: 1, title: 'Prepare a concept note' };
const step: TimelineActionTarget = { kind: 'step', id: 20, dreamId: 1, title: 'Search literature' };
const task: TimelineActionTarget = { kind: 'task', id: 31, dreamId: 1, title: 'Summarise findings' };

function Harness({ onChanged, onDreamArchived, planSteps = steps }: {
  onChanged: () => Promise<void>; onDreamArchived?: (id: number) => void; planSteps?: typeof steps;
}) {
  const actions = useTimelineActions({ token: 'token', steps: planSteps, onChanged, onDreamArchived });
  return (
    <>
      {[dream, goal, step, task].map((target) => (
        <span key={target.kind}>
          <Button onClick={() => actions.addChild(target)}>{`add to ${target.kind}`}</Button>
          <Button onClick={() => void actions.archive(target)}>{`archive ${target.kind}`}</Button>
          <Button onClick={() => void actions.restore(target)}>{`restore ${target.kind}`}</Button>
        </span>
      ))}
      {actions.dialogs}
    </>
  );
}

function setup(onDreamArchived?: (id: number) => void, planSteps = steps) {
  const onChanged = vi.fn().mockResolvedValue(undefined);
  renderPage(<Harness onChanged={onChanged} onDreamArchived={onDreamArchived} planSteps={planSteps} />);
  return onChanged;
}

describe('useTimelineActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    vi.mocked(goalApi.createGoal).mockResolvedValue(aGoal());
    vi.mocked(stepApi.createStep).mockResolvedValue(aStep());
    vi.mocked(taskApi.createTask).mockResolvedValue(aTask());
    vi.mocked(dreamApi.getDreamArchiveImpact).mockResolvedValue({ goals: 2, steps: 3, tasks: 4 } as never);
    vi.mocked(goalApi.getGoalArchiveImpact).mockResolvedValue({ steps: 3, tasks: 4 } as never);
  });

  it('adds a goal to a dream without leaving the timeline', async () => {
    const onChanged = setup();
    await userEvent.click(screen.getByRole('button', { name: 'add to dream' }));
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Learn AI tools');
    await userEvent.click(dialog.getByRole('button', { name: 'Add a goal' }));
    expect(goalApi.createGoal).toHaveBeenCalledWith('token', expect.objectContaining({ dreamId: 1, title: 'Learn AI tools', status: 'NOT_STARTED' }), expect.any(String));
    expect(onChanged).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('adds a step after its siblings, owned by the signed-in user', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'add to goal' }));
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Define the gap');
    const submit = dialog.getByRole('button', { name: 'Add a step' });
    // V38.17: the date is optional, so the step can be saved without one.
    expect(submit).toBeEnabled();
    await userEvent.type(dialog.getByLabelText(/^Target Date \(optional\)/), '2027-01-15');
    await userEvent.click(submit);
    expect(stepApi.createStep).toHaveBeenCalledWith('token', expect.objectContaining({
      goalId: 10, title: 'Define the gap', owner: 'Test Participant', sequenceNumber: 5, targetDate: '2027-01-15',
    }), expect.any(String));
  });

  it('adds a task with owner and due date, and shows a refusal from the server', async () => {
    vi.mocked(taskApi.createTask).mockRejectedValueOnce(new Error('Due date is after the step target date.'));
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'add to step' }));
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Search PubMed');
    await userEvent.type(dialog.getByLabelText(/^Due Date/), '2026-12-10');
    await userEvent.click(dialog.getByRole('button', { name: 'Add a task' }));
    expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({ stepId: 20, title: 'Search PubMed', owner: 'Test Participant', dueDate: '2026-12-10' }), expect.any(String));
    expect(await dialog.findByText('Due date is after the step target date.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('adds a step with no date, and a task with no date that takes its step\'s date (V38.17)', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'add to goal' }));
    let dialog = within(screen.getByRole('dialog'));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Define the gap');
    await userEvent.click(dialog.getByRole('button', { name: 'Add a step' }));
    expect(stepApi.createStep).toHaveBeenCalledWith('token', expect.objectContaining({ title: 'Define the gap', targetDate: undefined }), expect.any(String));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole('button', { name: 'add to step' }));
    dialog = within(screen.getByRole('dialog'));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Search PubMed');
    expect(dialog.getByText(/No date chosen: due with the step on/)).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Add a task' }));
    expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({ stepId: 20, dueDate: steps[0].targetDate }), expect.any(String));
  });

  it('asks for a task due date only when its step, goal and dream have none (V38.17)', async () => {
    setup(undefined, [aStep({ id: 20, goalId: 10, sequenceNumber: 1, targetDate: undefined })]);
    await userEvent.click(screen.getByRole('button', { name: 'add to step' }));
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.type(dialog.getByRole('textbox', { name: 'Title' }), 'Search PubMed');
    expect(dialog.getByRole('button', { name: 'Add a task' })).toBeEnabled();
    await userEvent.click(dialog.getByRole('button', { name: 'Add a task' }));
    expect(await dialog.findAllByText('Its step, goal and dream have no date, so choose a due date.')).not.toHaveLength(0);
    expect(taskApi.createTask).not.toHaveBeenCalled();
  });

  it('archives after confirming, shows what else is archived, and offers Undo', async () => {
    const onChanged = setup();
    await userEvent.click(screen.getByRole('button', { name: 'archive goal' }));
    expect(await screen.findByText(/also archives 3 steps and 4 tasks/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(goalApi.archiveGoal).toHaveBeenCalledWith('token', 10);
    expect(onChanged).toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'GOAL', id: 10 }] });
  });

  it('tells the page when a dream is archived', async () => {
    const onDreamArchived = vi.fn();
    setup(onDreamArchived);
    await userEvent.click(screen.getByRole('button', { name: 'archive dream' }));
    await screen.findByText(/also archives 2 goals, 3 steps and 4 tasks/);
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(onDreamArchived).toHaveBeenCalledWith(1));
    expect(dreamApi.archiveDream).toHaveBeenCalledWith('token', 1);
  });

  it('archives a task with one press and restores a step (V102, FR-102-09)', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'archive task' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(taskApi.archiveTask).toHaveBeenCalledWith('token', 31);
    await userEvent.click(screen.getByRole('button', { name: 'restore step' }));
    expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'STEP', id: 20 }] });
  });

  it('V94: says in the question why a record was not archived, and archives it on the next try', async () => {
    const onChanged = setup();
    vi.mocked(stepApi.archiveStep).mockRejectedValueOnce(new Error('Step has open tasks.')).mockResolvedValueOnce(undefined as never);
    await userEvent.click(screen.getByRole('button', { name: 'archive step' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    const question = await expectErrorInDialog('Step has open tasks.');
    expect(onChanged).not.toHaveBeenCalled();
    await userEvent.click(question.getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onChanged).toHaveBeenCalled();
  });

  it('does not archive when cancelled', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'archive step' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(stepApi.archiveStep).not.toHaveBeenCalled();
  });
});
