import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import { movePlanItem } from '../../api/planMoveApi';
import { createProgressLog } from '../../api/progressLogApi';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { Dream, Goal, TaskItem, VisionStep } from '../../types/vision';
import { VisionMapTree } from './VisionMapTree';

vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/progressLogApi');
vi.mock('../../api/planMoveApi');
vi.mock('../../api/obstacleApi', () => ({ listObstacles: vi.fn().mockResolvedValue([]) }));
vi.mock('../record-detail/RecordDetail', () => ({
  RecordDetail: ({ kind, id }: { kind: string; id: number }) => <p>{`Detail of ${kind} ${id}`}</p>,
}));

const ME = { id: 1, fullName: 'Sok Dara', email: 'dara@example.com', role: 'USER' };
// Wednesday 9 December 2026: the week runs to Sunday the 13th.
const NOW = new Date('2026-12-09T10:00:00');

const dream = aDream({ id: 1, title: 'Become a researcher', targetDate: '2028-06-30' });
const note = aGoal({ id: 10, dreamId: 1, title: 'Prepare one concept note', sortOrder: 0, targetDate: '2027-06-30' });
const tools = aGoal({ id: 11, dreamId: 1, title: 'Learn AI research tools', sortOrder: 1, targetDate: '2027-06-30' });
const literature = aStep({ id: 20, goalId: 10, title: 'Search literature', sequenceNumber: 1, targetDate: '2027-03-31' });
const rationale = aStep({ id: 21, goalId: 10, title: 'Write rationale', sequenceNumber: 2, targetDate: '2027-03-31' });
const venue = aTask({ id: 30, stepId: 20, title: 'Book the venue', code: 'T-014', dueDate: '2026-12-01', sortOrder: 0 });
const library = aTask({ id: 31, stepId: 20, title: 'Ask the library', code: 'T-031', dueDate: '2027-02-01', status: 'BLOCKED',
  blockerReason: 'Closed for the holidays', sortOrder: 1 });
const outline = aTask({ id: 32, stepId: 21, title: 'Draft the outline', code: 'T-032', dueDate: '2026-12-11', sortOrder: 0 });

function renderTree(options: { dream?: Dream; goals?: Goal[]; steps?: VisionStep[]; tasks?: TaskItem[] } = {}) {
  const onDataChange = vi.fn().mockResolvedValue(undefined);
  const view = renderPage(
    <VisionMapTree dream={options.dream ?? dream} visionAreaName="Career" goals={options.goals ?? [note, tools]}
      steps={options.steps ?? [literature, rationale]} tasks={options.tasks ?? [venue, library, outline]} token="token"
      onDataChange={onDataChange} />,
    { auth: { user: ME } },
  );
  return { ...view, onDataChange };
}

/** A row by its title; Find may split the title around a <mark>. */
const titleEl = (title: string) => [...document.querySelectorAll('.map-title')].find((element) => element.textContent === title);
const item = (title: string) => titleEl(title)?.closest('[role="treeitem"]') as HTMLElement;
const shown = (title: string) => titleEl(title) !== undefined;
const tool = (name: string) => screen.getByRole('button', { name });

describe('VisionMapTree on a phone (BRD 85)', () => {
  beforeEach(() => {
    vi.mocked(movePlanItem).mockResolvedValue({
      kind: 'TASK', id: 30, parentId: 21, parentTitle: 'Write rationale', position: 2, count: 2, removedLinks: [], later: null, parents: [], undo: null,
    });
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    vi.clearAllMocks();
    localStorage.clear();
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width:600px') || query.includes('max-width: 599.95px') || query.includes('pointer: coarse'),
      media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    for (const module of [dreamApi, goalApi, stepApi, taskApi]) {
      for (const value of Object.values(module)) {
        if (vi.isMockFunction(value)) value.mockResolvedValue(undefined);
      }
    }
    vi.mocked(createProgressLog).mockResolvedValue(undefined as never);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('opens no help by itself on a touch screen (FR-85-21)', () => {
    renderTree();
    expect(screen.queryByRole('heading', { name: 'How to use the tree' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Keys' })).not.toBeInTheDocument();
  });

  it('changes a status in two taps with the status sheet (AC-85-05)', async () => {
    const { onDataChange } = renderTree();
    await userEvent.click(screen.getByRole('button', { name: 'Status of Book the venue: Not started. Change it' }));
    const sheet = screen.getByRole('dialog', { name: 'Change status' });
    await userEvent.click(within(sheet).getByRole('button', { name: /^In progress/ }));
    await waitFor(() => expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 30, 'IN_PROGRESS'));
    await waitFor(() => expect(onDataChange).toHaveBeenCalled());
  });

  it('sets a task to 50% in three taps (AC-85-05)', async () => {
    renderTree();
    await userEvent.click(screen.getByRole('button', { name: 'Status of Book the venue: Not started. Change it' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '50%' }));
    await waitFor(() => expect(createProgressLog).toHaveBeenCalledWith('token', expect.objectContaining({ relatedTaskId: 30, progressPercentAfter: 50 })));
  });

  it('asks why a task is blocked and will not save without a reason (AC-85-06)', async () => {
    renderTree();
    await userEvent.click(screen.getByRole('button', { name: 'Status of Book the venue: Not started. Change it' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Blocked/ }));
    const sheet = screen.getByRole('dialog', { name: 'What is blocking it?' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'Mark as blocked' }));
    expect(within(sheet).getByText('Say what is blocking it, so you know what to fix.')).toBeInTheDocument();
    expect(taskApi.updateTask).not.toHaveBeenCalled();
    await userEvent.type(within(sheet).getByRole('textbox', { name: 'Blocker reason' }), 'The hall is closed');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Mark as blocked' }));
    await waitFor(() => expect(taskApi.updateTask).toHaveBeenCalledWith('token', 30,
      expect.objectContaining({ status: 'BLOCKED', blockerReason: 'The hall is closed' })));
  });

  it('moves the first task down and Undo puts it back (AC-85-07)', async () => {
    renderTree();
    await userEvent.click(within(item('Book the venue')).getAllByRole('button', { name: 'Task actions' })[0]);
    expect(screen.queryByRole('menuitem', { name: 'Move up' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move down' }));
    await waitFor(() => expect(taskApi.reorderTasks).toHaveBeenCalledWith('token', 20, [31, 30]));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(taskApi.reorderTasks).toHaveBeenLastCalledWith('token', 20, [30, 31]));
  });

  it('moves a task to another step with Move to… (FR-85-15)', async () => {
    renderTree();
    await userEvent.click(within(item('Book the venue')).getAllByRole('button', { name: 'Task actions' })[0]);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to…' }));
    const sheet = screen.getByRole('dialog', { name: 'Move to…' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'Write rationale' }));
    await waitFor(() => expect(movePlanItem).toHaveBeenCalledWith('token', 'task', 30, 21));
  });

  it('shows only one goal until Back to the whole dream (AC-85-08)', async () => {
    renderTree();
    await userEvent.click(within(item('Prepare one concept note')).getAllByRole('button', { name: 'Goal actions' })[0]);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Show only this goal' }));
    expect(screen.getByText('Showing one goal: Prepare one concept note')).toBeInTheDocument();
    expect(shown('Learn AI research tools')).toBe(false);
    expect(shown('Book the venue')).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Back to the whole dream' }));
    expect(shown('Learn AI research tools')).toBe(true);
  });

  it('opens the record when a title is tapped (FR-85-16)', async () => {
    renderTree();
    await userEvent.click(screen.getByRole('button', { name: 'Book the venue' }));
    expect(await screen.findByText('Detail of task 30')).toBeInTheDocument();
  });

  it('says how many rows a filter shows, with Clear (FR-85-23)', async () => {
    renderTree();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find in plan (title, code or owner)' }), 'venue');
    expect(await screen.findByText(/\d+ shown/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText(/\d+ shown/)).not.toBeInTheDocument();
  });

  it('moves a step to another goal (FR-85-15)', async () => {
    renderTree();
    await userEvent.click(within(item('Search literature')).getAllByRole('button', { name: 'Step actions' })[0]);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to…' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Move to…' })).getByRole('button', { name: 'Learn AI research tools' }));
    await waitFor(() => expect(movePlanItem).toHaveBeenCalledWith('token', 'step', 20, 11));
  });

  it('moves the second task up (FR-85-15)', async () => {
    renderTree();
    await userEvent.click(within(item('Ask the library')).getAllByRole('button', { name: 'Task actions' })[0]);
    expect(screen.queryByRole('menuitem', { name: 'Move down' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move up' }));
    await waitFor(() => expect(taskApi.reorderTasks).toHaveBeenCalledWith('token', 20, [31, 30]));
  });

  it('sets a typed progress, and goes back from Blocked without saving (FR-85-13, FR-85-14)', async () => {
    renderTree();
    await userEvent.click(screen.getByRole('button', { name: 'Status of Book the venue: Not started. Change it' }));
    const sheet = screen.getByRole('dialog', { name: 'Change status' });
    const box = within(sheet).getByRole('spinbutton', { name: 'Or type a number (0 to 100)' });
    await userEvent.clear(box);
    await userEvent.type(box, '130');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Set' }));
    expect(createProgressLog).not.toHaveBeenCalled();
    await userEvent.click(within(sheet).getByRole('button', { name: /^Blocked/ }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'What is blocking it?' })).getByRole('button', { name: 'Back' }));
    const again = screen.getByRole('dialog', { name: 'Change status' });
    await userEvent.clear(within(again).getByRole('spinbutton'));
    await userEvent.type(within(again).getByRole('spinbutton'), '30');
    await userEvent.click(within(again).getByRole('button', { name: 'Set' }));
    await waitFor(() => expect(createProgressLog).toHaveBeenCalledWith('token', expect.objectContaining({ relatedTaskId: 30, progressPercentAfter: 30 })));
    expect(taskApi.updateTask).not.toHaveBeenCalled();
  });

  it('shows only one step, and closes the status sheet without a change (FR-85-20)', async () => {
    renderTree();
    await userEvent.click(within(item('Write rationale')).getAllByRole('button', { name: 'Step actions' })[0]);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Show only this step' }));
    expect(screen.getByText('Showing one step: Write rationale')).toBeInTheDocument();
    expect(shown('Search literature')).toBe(false);
    expect(shown('Draft the outline')).toBe(true);

    await userEvent.click(screen.getByRole('button', { name: /^Status of Draft the outline/ }));
    const sheet = screen.getByRole('dialog', { name: 'Change status' });
    await userEvent.click(within(sheet).getByRole('button', { name: /\(now\)/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Status of Draft the outline/ }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Change status' })).getByRole('button', { name: 'Close' }));
    expect(taskApi.updateTaskStatus).not.toHaveBeenCalled();
  });
});
