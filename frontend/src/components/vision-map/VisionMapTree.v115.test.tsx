import { act, createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as planMoveApi from '../../api/planMoveApi';
import type { PlanMoveResult } from '../../api/planMoveApi';
import * as taskApi from '../../api/taskApi';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { currentLocation, renderPage } from '../../test/render';
import { MARKED_FOR_MS } from './tree/useShownRow';
import { VisionMapTree } from './VisionMapTree';

vi.mock('../../api/planMoveApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/obstacleApi', () => ({ listObstacles: vi.fn().mockResolvedValue([]) }));
vi.mock('../record-detail/RecordDetail', () => ({ RecordDetail: () => <p>Record</p> }));

/** V115: moving, dragging and showing on the map, on a computer. The goal and one step share the number 7. */
const dream = aDream({ id: 1, title: 'Own a home' });
const book = aDream({ id: 2, title: 'Write a book' });
const goals = [aGoal({ id: 7, dreamId: 1, title: 'Save a deposit', sortOrder: 0 }), aGoal({ id: 8, dreamId: 1, title: 'Find a place', sortOrder: 1 }),
  aGoal({ id: 9, dreamId: 2, title: 'Draft' })];
const steps = [aStep({ id: 7, goalId: 7, title: 'Compare loans', sequenceNumber: 1 }), aStep({ id: 21, goalId: 7, title: 'Open an account', sequenceNumber: 2 }),
  aStep({ id: 22, goalId: 9, title: 'Outline' })];
const tasks = [aTask({ id: 30, stepId: 7, title: 'Call the bank', sortOrder: 0 }), aTask({ id: 31, stepId: 7, title: 'Ask a friend', sortOrder: 1, status: 'COMPLETED' }),
  aTask({ id: 32, stepId: 21, title: 'Bring a pass', sortOrder: 0 })];
const answer: PlanMoveResult = {
  kind: 'TASK', id: 30, parentId: 21, parentTitle: 'Open an account', position: 2, count: 2, removedLinks: [], later: null, parents: [], undo: 'signed',
};

const row = (title: string) => [...document.querySelectorAll('.map-title')].find((each) => each.textContent === title)
  ?.closest('[role="treeitem"]') as HTMLElement;
const grip = (title: string) => row(title).querySelector('.map-grip') as HTMLElement;
const dataTransfer = { effectAllowed: '', dropEffect: '' };

type Props = Partial<Parameters<typeof VisionMapTree>[0]>;
function tree(props: Props = {}) {
  return (
    <VisionMapTree dream={dream} allDreams={[dream, book]} visionAreaName="Home" goals={goals} steps={steps} tasks={tasks} token="token"
      onDataChange={onDataChange} {...props} />
  );
}
const onDataChange = vi.fn().mockResolvedValue(undefined);
const renderTree = (props: Props = {}) => renderPage(tree(props));

async function moveCallTheBank(target: string) {
  await userEvent.click(within(row('Call the bank')).getByRole('button', { name: 'Task actions' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move to…' }));
  await userEvent.click(within(await screen.findByRole('dialog', { name: 'Move to…' })).getByRole('button', { name: target }));
}

/** Drags one row over another and lets go. Answers whether the row said it can take it. */
function drag(from: string, to: string) {
  fireEvent.dragStart(grip(from), { dataTransfer });
  const over = createEvent.dragOver(row(to), { dataTransfer });
  fireEvent(row(to), over);
  if (over.defaultPrevented) fireEvent.drop(row(to), { dataTransfer });
  fireEvent.dragEnd(grip(from), { dataTransfer });
  return over.defaultPrevented;
}

describe('VisionMapTree: moving (V115)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(planMoveApi.movePlanItem).mockResolvedValue(answer);
    vi.mocked(planMoveApi.undoPlanMove).mockResolvedValue({ ...answer, parentId: 7, parentTitle: 'Compare loans', position: 1, undo: null });
    vi.mocked(taskApi.reorderTasks).mockResolvedValue(undefined as never);
  });

  it('moves a task from its menu, says the place, and undoes it (AC-115-01, AC-115-02)', async () => {
    renderTree();
    await userEvent.click(within(row('Call the bank')).getByRole('button', { name: 'Task actions' }));
    expect(screen.getByRole('menuitem', { name: 'Move down' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move to…' }));
    const window = await screen.findByRole('dialog', { name: 'Move to…' });
    expect(within(window).getByText('Now under the step "Compare loans"')).toBeInTheDocument();
    expect(within(window).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['In this dream', 'Other dreams']);
    await userEvent.type(within(window).getByRole('searchbox', { name: 'Find a step' }), 'zzz');
    expect(within(window).getByText('Nothing matches')).toBeInTheDocument();
    await userEvent.clear(within(window).getByRole('searchbox'));
    await userEvent.click(within(within(window).getByRole('group', { name: 'Save a deposit' })).getByRole('button', { name: 'Open an account' }));

    expect(await screen.findByText('Moved to "Open an account", as task 2 of 2.')).toBeInTheDocument();
    expect(planMoveApi.movePlanItem).toHaveBeenCalledWith('token', 'task', 30, 21);
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    await waitFor(() => expect(row('Call the bank')).toHaveFocus());
    // Undo is still there after Show.
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(planMoveApi.undoPlanMove).toHaveBeenCalledWith('token', 'signed');
    expect(await screen.findByText('It is back under "Compare loans".')).toBeInTheDocument();
    expect(onDataChange).toHaveBeenCalledTimes(2);
  });

  it('keeps a refused move on the row, and says why an Undo is refused (FR-115-07, FR-115-12)', async () => {
    vi.mocked(planMoveApi.movePlanItem).mockRejectedValueOnce(new Error('That step is archived.'));
    vi.mocked(planMoveApi.undoPlanMove).mockRejectedValue(new Error('The step was archived, so nothing was changed.'));
    renderTree();
    await moveCallTheBank('Open an account');
    expect(await within(row('Call the bank')).findByText('That step is archived.')).toBeInTheDocument();
    await userEvent.click(within(row('Call the bank')).getByRole('button', { name: 'Try again' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('The step was archived, so nothing was changed.')).toBeInTheDocument();
  });

  it('opens the other dream when the item went there', async () => {
    vi.mocked(planMoveApi.movePlanItem).mockResolvedValue({ ...answer, parentId: 22, parentTitle: 'Outline' });
    renderTree();
    await moveCallTheBank('Outline');
    await userEvent.click(await screen.findByRole('button', { name: 'Show' }));
    expect(currentLocation()).toBe('/dreams/2?show=task-30');
  });

  it('takes a drop only from a brother, also when two kinds share a number (AC-115-04, FR-115-08 to FR-115-10)', async () => {
    renderTree();
    expect(drag('Call the bank', 'Open an account')).toBe(false);
    expect(await screen.findByText('Dragging changes the order. To put it under another step, use Move to….')).toBeInTheDocument();
    expect(drag('Call the bank', 'Bring a pass')).toBe(false);
    expect(drag('Compare loans', 'Find a place')).toBe(false);
    // The goal 7 over the step 7 of itself.
    expect(drag('Save a deposit', 'Compare loans')).toBe(false);
    expect(taskApi.reorderTasks).not.toHaveBeenCalled();
    expect(drag('Compare loans', 'Find a place')).toBe(false);
    await userEvent.click(await screen.findByRole('button', { name: 'Move to…' }));
    expect(await screen.findByRole('dialog', { name: 'Move to…' })).toHaveTextContent('Now under the goal "Save a deposit"');
  });

  it('says nothing when a row is let go over its own parent', () => {
    renderTree();
    drag('Call the bank', 'Compare loans');
    expect(screen.queryByText(/^Dragging changes the order/)).not.toBeInTheDocument();
  });

  it('gives a new order by dragging an Undo (FR-115-10)', async () => {
    renderTree();
    expect(drag('Call the bank', 'Ask a friend')).toBe(true);
    await waitFor(() => expect(taskApi.reorderTasks).toHaveBeenCalledWith('token', 7, [31, 30]));
    expect(await screen.findByText('Moved to place 2 of 2.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(taskApi.reorderTasks).toHaveBeenLastCalledWith('token', 7, [30, 31]));
  });

  it('says that dragging is off while Find is on, with Clear filters (FR-115-11)', async () => {
    renderTree();
    await userEvent.type(screen.getByRole('searchbox', { name: /^Find in plan/ }), 'bank');
    expect(fireEvent.dragStart(row('Call the bank').querySelector('.map-grip') as HTMLElement, { dataTransfer })).toBe(false);
    await userEvent.click(await screen.findByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('searchbox', { name: /^Find in plan/ })).toHaveValue('');
    expect(row('Ask a friend')).toBeInTheDocument();
  });
});

describe('VisionMapTree: an item brought into view (V115)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });
  const show = (id: number, nonce = 1) => ({ kind: 'task' as const, id, nonce });

  it('opens the way, marks the row, and keeps what was folded (AC-115-08, FR-115-17)', async () => {
    localStorage.setItem('vms-map-collapsed-1', JSON.stringify(['g7', 's7', 's21']));
    renderTree({ showRequest: show(30) });
    await waitFor(() => expect(row('Call the bank')).toHaveFocus());
    expect(row('Call the bank')).toHaveClass('map-row--shown');
    expect(row('Bring a pass')).toBeUndefined();
    expect(JSON.parse(localStorage.getItem('vms-map-collapsed-1') ?? '')).toEqual(['g7', 's7', 's21']);
    await waitFor(() => expect(row('Call the bank')).not.toHaveClass('map-row--shown'), { timeout: MARKED_FOR_MS + 2000 });
    // It can be folded again at once.
    act(() => row('Compare loans').focus());
    await userEvent.keyboard('{ArrowLeft}');
    expect(row('Call the bank')).toBeUndefined();
  }, 15000);

  it('puts a filter aside that would leave the item out, until the person wants it back (FR-115-18)', async () => {
    renderTree({ showRequest: show(31), statusFilter: 'BLOCKED' });
    expect(await screen.findByText('The filter is put aside to show this item.')).toBeInTheDocument();
    expect(row('Ask a friend')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show the map as before' }));
    expect(row('Ask a friend')).toBeUndefined();
    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
  });

  it('shows a hidden item for this visit, and does nothing for one that is not there', async () => {
    const hidden = tasks.map((task) => (task.id === 32 ? { ...task, hidden: true } : task));
    const page = { showHidden: false } as Props['page'];
    const view = renderTree({ tasks: hidden, page: { ...page, areaOptions: [], priorityOptions: [], statusOptions: [], area: '', priority: '', status: '' } as never, showRequest: show(32) });
    expect(await screen.findByText('This item is hidden. It shows for this visit only.')).toBeInTheDocument();
    expect(row('Bring a pass')).toBeInTheDocument();
    view.unmount();
    renderTree({ showRequest: show(999) });
    expect(document.querySelector('.map-row--shown')).toBeNull();
  });
});
