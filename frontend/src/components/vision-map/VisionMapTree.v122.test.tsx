import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as recordChangeApi from '../../api/recordChangeApi';
import * as taskApi from '../../api/taskApi';
import * as visibilityApi from '../../api/visibilityApi';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { renderPage } from '../../test/render';
import { VisionMapTree } from './VisionMapTree';
import { indexPlan, planCounts } from './tree/treeModel';

vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/visibilityApi');
vi.mock('../../api/recordChangeApi');
vi.mock('../../api/obstacleApi', () => ({ listObstacles: vi.fn().mockResolvedValue([]) }));
vi.mock('../record-detail/RecordDetail', () => ({
  RecordDetail: ({ kind, id, onClose }: { kind: string; id: number; onClose?: () => void }) => (
    <><p>{`Detail of ${kind} ${id}`}</p><button type="button" onClick={onClose}>Close</button></>
  ),
}));

const ME = { id: 1, fullName: 'Sample Person', email: 'sample@example.com', role: 'USER' };
const dream = aDream({ id: 1, title: 'Become a researcher', imageUrl: 'https://example.com/picture.png' });
const note = aGoal({ id: 10, dreamId: 1, title: 'Prepare one concept note', priority: 'HIGH', targetDate: undefined });
const literature = aStep({ id: 20, goalId: 10, title: 'Search literature' });
const pubmed = aTask({ id: 30, stepId: 20, title: 'Search PubMed', owner: 'Dara', status: 'IN_PROGRESS', progressPercent: 40 });
const venue = aTask({ id: 31, stepId: 20, title: 'Book the venue', owner: 'Maly', status: 'COMPLETED', progressPercent: 100 });
const library = aTask({ id: 32, stepId: 20, title: 'Ask the library', owner: 'Dara', status: 'BLOCKED', blockerReason: 'Closed' });

function renderTree(props: Partial<Parameters<typeof VisionMapTree>[0]> = {}) {
  const onDataChange = vi.fn().mockResolvedValue(undefined);
  renderPage(
    <VisionMapTree dream={dream} visionAreaName="Education" goals={[note]} steps={[literature]} tasks={[pubmed, venue, library]}
      token="token" onDataChange={onDataChange} {...props} />,
    { auth: { user: ME } },
  );
  return { onDataChange };
}

const item = (title: string) => [...document.querySelectorAll('.map-title')].find((element) => element.textContent === title)
  ?.closest('[role="treeitem"]') as HTMLElement;
const tick = (title: string) => screen.getByRole('checkbox', { name: `Mark ${title} as done` });
const press = async (title: string, menu: string, action: string) => {
  await userEvent.click(within(item(title)).getByRole('button', { name: menu }));
  await userEvent.click(screen.getByRole('menuitem', { name: action }));
};

describe('VisionMapTree in columns (BRD 122)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem('vms-map-help-seen', '1');
    vi.mocked(taskApi.updateTaskStatus).mockImplementation((_token, id, status, _note, progress) => Promise.resolve(
      aTask({ id, status: status as 'COMPLETED', progressPercent: progress ?? (status === 'COMPLETED' ? 100 : 40) }),
    ));
  });

  it('opens Find with / from a tick circle, and leaves / to a field that is typed in (NFR-124-01)', async () => {
    renderTree();
    const find = screen.getByRole('searchbox', { name: /^Find in plan/ });
    tick('Search PubMed').focus();
    await userEvent.keyboard('/');
    expect(find).toHaveFocus();
    expect(find).toHaveValue('');
    await userEvent.keyboard('a/b');
    expect(find).toHaveValue('a/b');
  });

  it('completes a task with a tick, shows it at once, and keeps the focus on the box (FR-122-20)', async () => {
    let answer: (value: Awaited<ReturnType<typeof taskApi.updateTaskStatus>>) => void = () => undefined;
    vi.mocked(taskApi.updateTaskStatus).mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    renderTree();
    await userEvent.click(tick('Search PubMed'));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 30, 'COMPLETED');
    expect(tick('Search PubMed')).toBeChecked();
    expect(within(item('Search PubMed')).getByText('Saving…')).toBeInTheDocument();
    // A second press while it saves is not sent.
    await userEvent.click(tick('Search PubMed'));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledTimes(1);
    answer(aTask({ id: 30, status: 'COMPLETED', progressPercent: 100 }));
    expect(await within(item('Search PubMed')).findByText('Saved')).toBeInTheDocument();
    expect(tick('Search PubMed')).toHaveFocus();
  });

  it('sets Not started and 0% in one save when the tick is taken away (FR-122-21)', async () => {
    renderTree();
    await userEvent.click(tick('Book the venue'));
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 31, 'NOT_STARTED', undefined, 0);
    expect(taskApi.updateTaskStatus).toHaveBeenCalledTimes(1);
  });

  it('takes the tick back when the server refuses, and says why', async () => {
    vi.mocked(taskApi.updateTaskStatus).mockRejectedValue(new Error('Not now.'));
    renderTree();
    await userEvent.click(tick('Search PubMed'));
    expect(await within(item('Search PubMed')).findByText('Not now.')).toBeInTheDocument();
    expect(tick('Search PubMed')).not.toBeChecked();
  });

  it('asks what changed when a blocked task is ticked (FR-122-22)', async () => {
    renderTree();
    await userEvent.click(tick('Ask the library'));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent('What changed');
    expect(taskApi.updateTaskStatus).not.toHaveBeenCalled();
  });

  it('ticks with Space on the row, and selects with Space in Select (NFR-122-01, FR-122-23)', async () => {
    renderTree();
    item('Search PubMed').focus();
    await userEvent.keyboard(' ');
    expect(taskApi.updateTaskStatus).toHaveBeenCalledWith('token', 30, 'COMPLETED');
    item('Prepare one concept note').focus();
    await userEvent.keyboard('s');
    expect(screen.queryByRole('checkbox', { name: /as done$/ })).not.toBeInTheDocument();
    item('Prepare one concept note').focus();
    await userEvent.keyboard(' ');
    expect(screen.getByRole('checkbox', { name: 'Select Prepare one concept note' })).toBeChecked();
    await userEvent.keyboard(' ');
    expect(screen.getByRole('checkbox', { name: 'Select Prepare one concept note' })).not.toBeChecked();
  });

  it('opens the record with a press on the title, and says once how to rename (FR-122-25)', async () => {
    renderTree();
    await userEvent.click(screen.getByRole('button', { name: 'Search literature' }));
    expect(await screen.findByText('Detail of step 20')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    const hint = screen.getByText(/A press on a title now opens it/);
    await userEvent.click(within(hint).getByRole('button', { name: 'Got it' }));
    expect(screen.queryByText(/A press on a title now opens it/)).not.toBeInTheDocument();
    await press('Search literature', 'Step actions', 'Rename');
    expect(await screen.findByRole('textbox', { name: 'Rename' })).toHaveFocus();
  });

  it('changes a priority in the row and shows the saved one at once (FR-122-24)', async () => {
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValue([{ kind: 'TASK', id: 30, saved: true, record: { ...pubmed, priority: 'CRITICAL' } }]);
    const { onDataChange } = renderTree();
    const row = item('Search PubMed');
    await userEvent.click(within(row).getByRole('button', { name: /^Priority/ }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Critical/ }));
    await waitFor(() => expect(onDataChange).toHaveBeenCalled());
    expect(within(item('Search PubMed')).getByText('Critical')).toBeInTheDocument();
  });

  it('reads a dash as "No date", and offers no change on a completed task', () => {
    renderTree();
    expect(within(item('Prepare one concept note')).getByText('No date')).toBeInTheDocument();
    expect(within(item('Book the venue')).queryByRole('button', { name: /^Priority/ })).not.toBeInTheDocument();
  });

  it('hides from the menu, and keeps the crossed eye in the row of a hidden record (D-122-5)', async () => {
    renderTree({ goals: [note, aGoal({ id: 11, dreamId: 1, title: 'Learn the tools', hidden: true, hiddenBy: 'SELF' as never })] });
    expect(within(item('Search PubMed')).queryByRole('button', { name: /^Hide/ })).not.toBeInTheDocument();
    await press('Search PubMed', 'Task actions', 'Hide');
    expect(visibilityApi.setVisibility).toHaveBeenCalled();
    expect(within(item('Learn the tools')).getByRole('button', { name: /^Show/ })).toBeInTheDocument();
  });

  it('finds a task by its owner (FR-122-08)', async () => {
    renderTree();
    await userEvent.type(screen.getByRole('searchbox'), 'maly');
    expect(screen.getByText('1 of 1')).toBeInTheDocument();
    expect(item('Book the venue')).toBeTruthy();
    expect(item('Search PubMed')).toBeUndefined();
  });

  it('keeps the density chosen for the tree (FR-122-09)', async () => {
    renderTree();
    expect(document.querySelector('.map-tree-area--standard')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'View' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Compact' }));
    expect(document.querySelector('.map-tree-area--compact')).not.toBeNull();
    expect(localStorage.getItem('vms-map-density')).toBe('"compact"');
  });

  it('has one card with the way to the other dreams, counts and one solid button (FR-122-01 to FR-122-04)', async () => {
    const onPick = vi.fn();
    const onNewDream = vi.fn();
    renderTree({ picker: {
      options: [{ id: 1, label: 'Become a researcher' }, { id: 2, label: 'Run a marathon' }],
      onPick, onNewDream, allDreams: '/vision-map', area: '/dreams?visionAreaId=1',
    } });
    const card = within(item('Become a researcher'));
    expect(card.getByText('1 goal · 1 step · 1 of 3 tasks done')).toBeInTheDocument();
    expect(card.getByRole('link', { name: 'Education' })).toHaveAttribute('href', '/dreams?visionAreaId=1');
    expect(card.getByText('Worked out')).toBeInTheDocument();
    expect(document.querySelectorAll('.MuiButton-contained')).toHaveLength(1);

    const title = card.getByRole('button', { name: 'Become a researcher: choose another dream' });
    await userEvent.click(title);
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Become a researcher' }));
    expect(onPick).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    await userEvent.click(title);
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Run a marathon' }));
    expect(onPick).toHaveBeenCalledWith(2);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());

    await press('Become a researcher', 'Dream actions', 'New dream');
    expect(onNewDream).toHaveBeenCalled();
    await userEvent.click(card.getByRole('button', { name: 'Add goal' }));
    expect(await screen.findByRole('textbox', { name: 'New goal title' })).toBeInTheDocument();
  });

  it('opens the add row with + on a goal and a step (FR-122-18)', async () => {
    renderTree();
    await userEvent.click(within(item('Search literature')).getByRole('button', { name: 'Add a task to Search literature' }));
    expect(await screen.findByRole('textbox', { name: 'New task title' })).toBeInTheDocument();
    await userEvent.click(within(item('Prepare one concept note')).getByRole('button', { name: 'Add a step to Prepare one concept note' }));
    expect(await screen.findByRole('textbox', { name: 'New step title' })).toBeInTheDocument();
  });

  it('leaves archived items out of the counts', () => {
    const index = indexPlan(dream, [note], [literature], [pubmed, { ...venue, archived: true }]);
    expect(planCounts(index)).toEqual({ goals: 1, steps: 1, tasks: 1, done: 0 });
  });
});
