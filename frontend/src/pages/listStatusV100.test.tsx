import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as idealPartnerProfileApi from '../api/idealPartnerProfileApi';
import * as recordChangeApi from '../api/recordChangeApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { getWorkStyleProfile } from '../api/workStyleProfileApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aStep, aTask, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import type { Goal, TaskItem, VisionStep, WorkStatus, WorkStyleProfile } from '../types/vision';
import { GoalsPage } from './GoalsPage';
import { StepsPage } from './StepsPage';
import { TasksBoardPage } from './TasksBoardPage';

vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/idealPartnerProfileApi');
vi.mock('../api/recordChangeApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');
vi.mock('../api/workStyleProfileApi');

/** A small server: what is saved is what is read next, as Undo needs it. */
let tasks: TaskItem[];
let steps: VisionStep[];
let goals: Goal[];

function change<T extends { id: number }>(list: T[], id: number, next: Partial<T>): T {
  const index = list.findIndex((item) => item.id === id);
  list[index] = { ...list[index], ...next };
  return list[index];
}

/** V103: the status goes through the record-changes calls; Undo puts back the whole record. */
function serveRecordChanges() {
  const listOf = { TASK: () => tasks, STEP: () => steps, GOAL: () => goals } as Record<string, () => { id: number }[]>;
  const history: { kind: string; id: number; before: object; after: string }[] = [];
  vi.mocked(recordChangeApi.applyRecordChanges).mockImplementation(async (_t, changes, answers = {}) => changes.map(({ kind, id, to }) => {
    const list = listOf[kind]();
    const before = { ...list.find((item) => item.id === id)! };
    const record = change(list, id, {
      status: to,
      ...(to === 'COMPLETED' && kind === 'TASK' && { progressPercent: 100 }),
      ...(answers.blockerReason && { blockerReason: answers.blockerReason }),
    } as object);
    history.push({ kind, id, before, after: JSON.stringify(record) });
    return { kind, id, saved: true, record, undo: String(history.length - 1) };
  }));
  vi.mocked(recordChangeApi.undoRecordChanges).mockImplementation(async (_t, entries) => entries.map((entry) => {
    const { kind, id, before, after } = history[Number(entry)];
    const list = listOf[kind]();
    const now = list.find((item) => item.id === id)!;
    const saved = JSON.stringify(now) === after;
    return { kind: kind as 'TASK', id, saved, code: saved ? undefined : 'CHANGED_ELSEWHERE', record: saved ? (list[list.indexOf(now)] = before as { id: number }) : now };
  }));
}

const rows = () => screen.getAllByRole('row').slice(1).map((line) => line.textContent ?? '');
const row = (title: string) => screen.getByText(title, { selector: 'td *, td' }).closest('tr') as HTMLElement;

async function choose(title: string, status: string) {
  await userEvent.click(within(row(title)).getByRole('button', { name: new RegExp(`^Status of ${title}:`) }));
  await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: status }));
}

/** V100 (FR-100-18 to FR-100-24): the status in the lists on a computer. */
describe('status in the lists', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, idealPartnerProfileApi, stepApi, taskApi, visionAreaApi]);
    serveRecordChanges();
    goals = [aGoal({ id: 1, dreamId: 1, title: 'Prepare a note', status: 'IN_PROGRESS' }), aGoal({ id: 2, dreamId: 1, title: 'Learn tools', status: 'IN_PROGRESS' })];
    steps = [aStep({ id: 1, goalId: 1, title: 'Search', status: 'IN_PROGRESS' }), aStep({ id: 2, goalId: 1, title: 'Write', status: 'IN_PROGRESS' })];
    tasks = [
      aTask({ id: 10, stepId: 1, title: 'Search PubMed', status: 'IN_PROGRESS', progressPercent: 40 }),
      aTask({ id: 11, stepId: 1, title: 'Search Scholar', status: 'IN_PROGRESS', progressPercent: 10 }),
      aTask({ id: 12, stepId: 1, title: 'Call the venue', status: 'BLOCKED', blockerReason: 'No budget' }),
    ];
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, visionAreaId: 1 })]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1 })]);
    vi.mocked(taskApi.listTasks).mockImplementation(async () => [...tasks]);
    vi.mocked(taskApi.getTask).mockImplementation(async (_t, id) => tasks.find((item) => item.id === id)!);
    vi.mocked(taskApi.updateTaskStatus).mockImplementation(async (_t, id, status) => change(tasks, id, {
      status: status as WorkStatus, ...(status === 'COMPLETED' ? { progressPercent: 100 } : {}),
    }));
    vi.mocked(taskApi.updateTask).mockImplementation(async (_t, id, request) => change(tasks, id, request as Partial<TaskItem>));
    vi.mocked(stepApi.listSteps).mockImplementation(async () => [...steps]);
    vi.mocked(stepApi.getStep).mockImplementation(async (_t, id) => steps.find((item) => item.id === id)!);
    vi.mocked(stepApi.updateStepStatus).mockImplementation(async (_t, id, status) => change(steps, id, { status: status as WorkStatus }));
    vi.mocked(goalApi.listGoals).mockImplementation(async () => [...goals]);
    vi.mocked(goalApi.getGoal).mockImplementation(async (_t, id) => goals.find((item) => item.id === id)!);
    vi.mocked(goalApi.updateGoalStatus).mockImplementation(async (_t, id, status) => change(goals, id, { status: status as WorkStatus }));
    vi.mocked(getWorkStyleProfile).mockResolvedValue({ dominant: null } as WorkStyleProfile);
    vi.mocked(goalApi.goalHasLinkedPartner).mockResolvedValue(true);
  });

  it('completes a task in two presses, keeps its row in place under a filter, and undoes status and progress', async () => {
    renderPage(<TasksBoardPage />, { route: '/tasks?status=IN_PROGRESS' });
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    const before = rows().length;
    await choose('Search PubMed', 'Completed');
    expect(await screen.findByText('"Search PubMed" is now Completed.')).toBeInTheDocument();
    expect(rows()).toHaveLength(before);
    expect(within(row('Search PubMed')).getByRole('button', { name: /: Completed\. Change it$/ })).toBeInTheDocument();
    expect(taskApi.listTasks).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Undone: Search PubMed')).toBeInTheDocument();
    expect(tasks[0]).toMatchObject({ status: 'IN_PROGRESS', progressPercent: 40 });
    await waitFor(() => expect(within(row('Search PubMed')).getByRole('button', { name: /: In Progress\. Change it$/ })).toBeInTheDocument());
  });

  it('asks what blocks a task, and undoes the reason too', async () => {
    renderPage(<TasksBoardPage />);
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await choose('Search PubMed', 'Blocked');
    await userEvent.type(await screen.findByRole('textbox', { name: 'Blocker reason' }), 'No library card');
    await userEvent.click(screen.getByRole('button', { name: 'Mark blocked' }));
    await waitFor(() => expect(tasks[0]).toMatchObject({ status: 'BLOCKED', blockerReason: 'No library card' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(tasks[0].status).toBe('IN_PROGRESS'));
    expect(tasks[0].blockerReason).not.toBe('No library card');
  });

  it('asks what changed when a task leaves Blocked, then offers Undo', async () => {
    renderPage(<TasksBoardPage />);
    await screen.findByText('Call the venue', { selector: 'td *, td' });
    await choose('Call the venue', 'In Progress');
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByRole('textbox'), 'Budget approved');
    await userEvent.click(within(dialog).getAllByRole('button').find((button) => button.getAttribute('type') === 'submit')!);
    await waitFor(() => expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith('token',
      [expect.objectContaining({ kind: 'TASK', id: 12, to: 'IN_PROGRESS' })], { changeNote: 'Budget approved' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(tasks[2]).toMatchObject({ status: 'BLOCKED', blockerReason: 'No budget' }));
  });

  it('undoes nothing when the task was changed elsewhere, and shows it as it is now', async () => {
    renderPage(<TasksBoardPage />);
    await screen.findByText('Search PubMed', { selector: 'td *, td' });
    await choose('Search PubMed', 'Completed');
    change(tasks, 10, { status: 'PAUSED' });
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('"Search PubMed" was changed elsewhere, so nothing was undone.')).toBeInTheDocument();
    expect(tasks[0].status).toBe('PAUSED');
    await waitFor(() => expect(within(row('Search PubMed')).getByRole('button', { name: /: Paused\. Change it$/ })).toBeInTheDocument());
  });

  it.each([
    ['steps', () => <StepsPage />, 'Search', () => steps[0]], ['goals', () => <GoalsPage />, 'Prepare a note', () => goals[0]],
  ] as const)('changes and undoes the status in the list of %s', async (path, page, title, saved) => {
    renderPage(page(), { route: `/${path}?status=IN_PROGRESS` });
    await screen.findByText(title, { selector: 'td *, td' });
    const before = rows().length;
    await choose(title, 'Waiting');
    expect(await screen.findByText(`"${title}" is now Waiting.`)).toBeInTheDocument();
    expect(rows()).toHaveLength(before);
    expect(saved().status).toBe('WAITING');
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(saved().status).toBe('IN_PROGRESS'));
  });
});
