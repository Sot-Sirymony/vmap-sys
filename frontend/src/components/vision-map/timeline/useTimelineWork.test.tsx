import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as recordChangeApi from '../../../api/recordChangeApi';
import * as taskApi from '../../../api/taskApi';
import type { DateChange } from '../../../hooks/useTimelineReschedule';
import { aDream, aGoal, aStep, aTask } from '../../../test/builders';
import { renderPage } from '../../../test/render';
import type { TaskItem } from '../../../types/vision';
import { VisionMapTimeline } from '../VisionMapTimeline';
import { useTimelineWork } from './useTimelineWork';

vi.mock('../../../api/recordChangeApi');
vi.mock('../../../api/taskApi');

const dream = aDream({ id: 1, code: 'D-001', title: 'Become a researcher', targetDate: '2027-03-31', status: 'ACTIVE' });
const goal = aGoal({ id: 10, dreamId: 1, code: 'G-001', title: 'Write the paper', targetDate: '2027-02-28' });
const step = aStep({ id: 20, goalId: 10, code: 'S-001', title: 'Search literature', targetDate: '2027-01-31' });
const pubmed = aTask({ id: 30, stepId: 20, code: 'T-001', title: 'Search PubMed', startDate: '2026-12-01', dueDate: '2026-12-10', status: 'NOT_STARTED' });
const summary = aTask({ id: 31, stepId: 20, code: 'T-002', title: 'Summarise', startDate: undefined, dueDate: '2026-12-20', status: 'NOT_STARTED' });

function Host({ tasks, onChanged, onReschedule }: { tasks: TaskItem[]; onChanged: () => Promise<void>; onReschedule: (change: DateChange) => Promise<void> }) {
  const work = useTimelineWork({ token: 'token', dreams: [dream], goals: [goal], steps: [step], tasks, onChanged, onReschedule, openRecord: vi.fn() });
  return <VisionMapTimeline dream={dream} goals={[goal]} steps={[step]} tasks={tasks} onOpen={vi.fn()} onReschedule={onReschedule} work={work} today={20802} />;
}

function renderWork(tasks = [pubmed, summary], onReschedule = vi.fn<(change: DateChange) => Promise<void>>().mockResolvedValue(undefined)) {
  const onChanged = vi.fn().mockResolvedValue(undefined);
  renderPage(<Host tasks={tasks} onChanged={onChanged} onReschedule={onReschedule} />, { route: '/' });
  return { onChanged, onReschedule };
}

function asPhone() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('max-width:600px'), media: query, onchange: null,
    addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  }));
}

const saved = (record: object, id = 30, kind = 'TASK') => [{ kind, id, saved: true, record, undo: 'entry' }] as never;
const openTable = () => userEvent.click(screen.getByRole('button', { name: 'Table' }));
const rowOf = (title: string) => within(screen.getByRole('button', { name: title }).closest('tr') as HTMLElement);

describe('Working on the Timeline (BRD 124, FR-124-22 to FR-124-25)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(taskApi.updateTaskStatus).mockResolvedValue({ ...pubmed, status: 'COMPLETED', progressPercent: 100 });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('completes a task with its circle and offers Undo (FR-124-22)', async () => {
    const { onChanged } = renderWork();
    const circle = screen.getByRole('checkbox', { name: 'Mark Search PubMed as done' });
    await userEvent.click(circle);
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 30, 'COMPLETED', undefined, undefined);
    expect(await screen.findByText('"Search PubMed" is now Completed.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    expect(onChanged).toHaveBeenCalled();
  });

  it('completes a task in the list of a phone, with its status as a chip (FR-124-31, AC-124-13)', async () => {
    asPhone();
    renderWork([{ ...pubmed, status: 'WAITING' }, summary]);
    const item = within(screen.getByRole('button', { name: /Search PubMed/ }).closest('li') as HTMLElement);
    expect(item.getByText('Waiting')).toBeInTheDocument();
    await userEvent.click(item.getByRole('checkbox', { name: 'Mark Search PubMed as done' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 30, 'COMPLETED', undefined, undefined);
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  });

  it('opens a completed task again at 0%', async () => {
    renderWork([{ ...pubmed, status: 'COMPLETED', progressPercent: 100 }, summary]);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark Search PubMed as done' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 30, 'NOT_STARTED', undefined, 0);
  });

  it('suggests the step when its last task is completed', async () => {
    renderWork([pubmed]);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark Search PubMed as done' }));
    expect(await screen.findByText(/All tasks done/)).toBeInTheDocument();
  });

  it('asks what changed for a blocked task', async () => {
    renderWork([{ ...pubmed, status: 'BLOCKED', blockerReason: 'No access' }, summary]);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark Search PubMed as done' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(taskApi.updateTaskStatus).not.toHaveBeenCalled();
    await userEvent.type(dialog.getByRole('textbox'), 'Got access');
    await userEvent.click(dialog.getByRole('button', { name: 'Save' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 30, 'COMPLETED', 'Got access', undefined);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('says why a task could not be completed, and tries again', async () => {
    vi.mocked(taskApi.updateTaskStatus).mockRejectedValueOnce(new Error('No connection.'));
    renderWork();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark Search PubMed as done' }));
    const alert = within(await screen.findByRole('alert'));
    expect(alert.getByText('Search PubMed: No connection.')).toBeInTheDocument();
    await userEvent.click(alert.getByRole('button', { name: 'Try again' }));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByText('Search PubMed: No connection.')).not.toBeInTheDocument());
  });

  it('has the levels and the folding of the calendar in the Table (FR-124-23)', async () => {
    renderWork();
    await openTable();
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Plan item', 'Start', 'Due', 'Status', 'Progress', 'Owner']);
    expect(rowOf('Summarise').getByText('20 Dec 2026 (worked out)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Collapse Search literature' }));
    expect(screen.queryByRole('button', { name: 'Summarise' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Fold' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Expand all' }));
    expect(screen.getByRole('button', { name: 'Summarise' })).toBeInTheDocument();
  });

  it('changes a start date in its cell, and shows the reason of a refusal (AC-124-08)', async () => {
    const onReschedule = vi.fn<(change: DateChange) => Promise<void>>().mockRejectedValueOnce(new Error('The start date must be on or before the due date.')).mockResolvedValue(undefined);
    renderWork(undefined, onReschedule);
    await openTable();
    const choose = async (name: RegExp) => {
      await userEvent.click(screen.getByRole('button', { name }));
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Today' }));
    };
    await choose(/^Start date of Search PubMed/);
    expect(await screen.findByRole('alert')).toHaveTextContent('The start date must be on or before the due date.');
    await userEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await choose(/^Start date of Search literature/);
    expect(onReschedule).toHaveBeenLastCalledWith({ kind: 'step', id: 20, startDate: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) });
    expect(await rowOf('Search literature').findByText('Saved')).toBeInTheDocument();
  });

  it('changes a due date with the calls of V103, and a task keeps one', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue(saved({ ...pubmed, dueDate: '2027-01-05' }));
    renderWork();
    await openTable();
    await userEvent.click(screen.getByRole('button', { name: /^Due date of Search PubMed/ }));
    const choices = within(screen.getByRole('dialog'));
    expect(choices.queryByRole('button', { name: 'No date' })).not.toBeInTheDocument();
    await userEvent.click(choices.getByRole('button', { name: 'Tomorrow' }));
    expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith('token', [expect.objectContaining({ kind: 'TASK', id: 30, field: 'DATE', from: '2026-12-10' })], undefined);
    expect(await rowOf('Search PubMed').findByText('Saved')).toBeInTheDocument();
  });

  it('changes a status, and asks before a goal with open steps is completed', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue(saved({ ...goal, status: 'COMPLETED' }, 10, 'GOAL'));
    renderWork();
    await openTable();
    await userEvent.click(screen.getByRole('button', { name: /^Status of Write the paper/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Completed' }));
    expect(recordChangeApi.applyRecordChanges).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Complete anyway' }));
    expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith('token', [{ kind: 'GOAL', id: 10, field: 'STATUS', from: goal.status, to: 'COMPLETED' }], { confirmed: true });
  });

  it('asks the reason of a block and what changed after one', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue(saved({ ...summary, status: 'BLOCKED' }, 31));
    renderWork([{ ...pubmed, status: 'BLOCKED', blockerReason: 'No access' }, summary]);
    await openTable();
    await userEvent.click(screen.getByRole('button', { name: /^Status of Summarise/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Blocked' }));
    await userEvent.type(within(screen.getByRole('dialog')).getByRole('textbox'), 'Waiting for books');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /blocked/i }));
    await waitFor(() => expect(recordChangeApi.applyRecordChanges).toHaveBeenLastCalledWith('token', [expect.objectContaining({ id: 31, to: 'BLOCKED' })], { blockerReason: 'Waiting for books' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue(saved({ ...pubmed, status: 'IN_PROGRESS' }));
    await userEvent.click(screen.getByRole('button', { name: /^Status of Search PubMed/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'In progress' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Skip' }));
    await waitFor(() => expect(recordChangeApi.applyRecordChanges).toHaveBeenLastCalledWith('token', [expect.objectContaining({ id: 30, to: 'IN_PROGRESS' })], undefined));
  });
});
