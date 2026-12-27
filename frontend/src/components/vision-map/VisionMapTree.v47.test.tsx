import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import { aDream, aGoal, aStep, aTask } from '../../test/builders';
import { renderPage } from '../../test/render';
import type { Dream, Goal, TaskItem, VisionStep } from '../../types/vision';
import { VisionMapTree } from './VisionMapTree';

vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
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
/** V101 (FR-101-19): Hide completed, Fold, Select and Tree help are in the View menu; what is on has a chip. */
const inView = async (name: string) => {
  await userEvent.click(tool('View'));
  await userEvent.click(screen.getByRole(/^(Hide|Select|Tree)/.test(name) ? 'menuitemcheckbox' : 'menuitem', { name }));
};
const isOn = (name: string) => screen.queryByRole('button', { name: `Turn off: ${name}` }) !== null;

describe('VisionMapTree: an easier, faster, clearer Tree (BRD 47)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem('vms-map-help-seen', '1');
    for (const module of [dreamApi, goalApi, stepApi, taskApi]) {
      for (const value of Object.values(module)) {
        if (vi.isMockFunction(value)) value.mockResolvedValue(undefined);
      }
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows no empty add fields and no select boxes, only one + Add link per parent (AC-47-01)', () => {
    renderTree();
    expect(screen.queryByRole('textbox', { name: /^New (goal|step|task) title$/ })).not.toBeInTheDocument();
    expect(screen.queryAllByRole('checkbox', { name: /^Select/ })).toHaveLength(0);
    expect(tool('Add goal to Become a researcher')).toBeInTheDocument();
    expect(tool('Add step to Prepare one concept note')).toBeInTheDocument();
    expect(tool('Add task to Search literature')).toBeInTheDocument();
    expect(tool('Add task to Write rationale')).toBeInTheDocument();
    // An empty goal keeps its nudge, with the link inside it.
    expect(screen.getByText('No steps yet — what has to happen, in order, to reach this goal?').closest('.map-nudge'))
      .toContainElement(tool('Add step to Learn AI research tools'));
    // V122 (FR-122-23): select boxes are there only in Select, not on hover.
    fireEvent.mouseEnter(item('Search literature'));
    expect(screen.queryByRole('checkbox', { name: 'Select Search literature' })).not.toBeInTheDocument();
  });

  it('sums up the plan on the dream row and marks late and blocked rows in words (AC-47-06)', () => {
    renderTree();
    const dreamRow = within(item('Become a researcher'));
    expect(dreamRow.getByRole('button', { name: '1 late: show them' })).toBeInTheDocument();
    expect(dreamRow.getByRole('button', { name: '1 blocked: show them' })).toBeInTheDocument();
    expect(dreamRow.getByRole('button', { name: '1 due this week: show them' })).toBeInTheDocument();
    expect(within(item('Book the venue')).getByText('Late', { selector: '.map-marker' })).toBeInTheDocument();
    expect(within(item('Ask the library')).getByText('Blocked', { selector: '.map-marker' })).toBeInTheDocument();
    expect(within(item('Search literature')).getByText('1 late')).toBeInTheDocument();
    expect(within(item('Search literature')).getByText('1 blocked')).toBeInTheDocument();
    expect(within(item('Prepare one concept note')).getByText('1 late')).toBeInTheDocument();
    expect(item('Learn AI research tools').querySelector('.map-marker')).toBeNull();
  });

  it('says all is on track when nothing is late, blocked or due this week', () => {
    renderTree({ tasks: [{ ...outline, dueDate: '2027-01-20' }] });
    expect(within(item('Become a researcher')).getByText('All on track')).toBeInTheDocument();
  });

  it('shows only what needs attention, with its parents, from the summary line (AC-47-07)', async () => {
    renderTree();
    await userEvent.click(within(item('Become a researcher')).getByRole('button', { name: '1 late: show them' }));
    expect(tool('Needs attention')).toHaveAttribute('aria-pressed', 'true');
    for (const title of ['Prepare one concept note', 'Search literature', 'Book the venue', 'Ask the library']) {
      expect(shown(title)).toBe(true);
    }
    expect(shown('Draft the outline')).toBe(false);
    expect(shown('Learn AI research tools')).toBe(false);
  });

  it('turns on Due this week from the summary line', async () => {
    renderTree();
    await userEvent.click(within(item('Become a researcher')).getByRole('button', { name: '1 due this week: show them' }));
    expect(tool('Due this week')).toHaveAttribute('aria-pressed', 'true');
    expect(shown('Draft the outline')).toBe(true);
    expect(shown('Book the venue')).toBe(false);
  });

  it('says Nothing matches and clears the filters (AC-47-08)', async () => {
    renderTree({ tasks: [outline] });
    await userEvent.click(tool('Needs attention'));
    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
    await userEvent.click(tool('Clear filters'));
    expect(tool('Needs attention')).toHaveAttribute('aria-pressed', 'false');
    expect(shown('Draft the outline')).toBe(true);
  });

  it('finds a task by title or code, shows its parents, and Esc restores the Tree (AC-47-04, AC-47-05)', async () => {
    renderTree();
    const find = screen.getByRole('searchbox', { name: 'Find in plan (title, code or owner)' });
    await userEvent.type(find, 'venue');
    expect(screen.getByText('1 of 1')).toBeInTheDocument();
    expect(screen.getByText('1 match(es)')).toBeInTheDocument();
    for (const title of ['Prepare one concept note', 'Search literature']) expect(shown(title)).toBe(true);
    expect(shown('Draft the outline')).toBe(false);
    expect(screen.getByText('venue', { selector: 'mark' })).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(item('Book the venue')).toHaveClass('map-row--current-match');
    await userEvent.keyboard('{Escape}');
    expect(find).toHaveValue('');
    expect(shown('Draft the outline')).toBe(true);

    await userEvent.type(find, 'T-014');
    expect(screen.getByText('1 of 1')).toBeInTheDocument();
    expect(shown('Book the venue')).toBe(true);
    expect(shown('Ask the library')).toBe(false);
    await userEvent.clear(find);
    await userEvent.type(find, 'nothing like this');
    expect(screen.getByText('No match')).toBeInTheDocument();
  });

  it('opens folded to the level the Plan checklist asks for (V54 FR-54-05)', () => {
    renderPage(
      <VisionMapTree dream={dream} visionAreaName="Career" goals={[note, tools]} steps={[literature, rationale]}
        tasks={[venue, library, outline]} token="token" onDataChange={vi.fn().mockResolvedValue(undefined)} initialFold="goalsOnly" />,
      { auth: { user: ME } },
    );
    expect(shown('Prepare one concept note')).toBe(true);
    expect(shown('Search literature')).toBe(false);
  });

  it('folds the whole Tree, and keeps the fold for this dream (AC-47-03, FR-47-02)', async () => {
    const { unmount } = renderTree();
    await inView('Collapse all');
    expect(shown('Prepare one concept note')).toBe(false);
    await inView('Goals only');
    expect(shown('Prepare one concept note')).toBe(true);
    expect(shown('Search literature')).toBe(false);
    unmount();
    renderTree();
    expect(shown('Prepare one concept note')).toBe(true);
    expect(shown('Search literature')).toBe(false);
    await inView('Down to steps');
    expect(shown('Search literature')).toBe(true);
    expect(shown('Book the venue')).toBe(false);
    await inView('Expand all');
    expect(shown('Book the venue')).toBe(true);
  });

  it('remembers the quick filters for this dream (FR-47-19)', async () => {
    const { unmount } = renderTree();
    await inView('Hide completed');
    unmount();
    renderTree();
    expect(isOn('Hide completed')).toBe(true);
    await userEvent.click(tool('Turn off: Hide completed'));
    expect(isOn('Hide completed')).toBe(false);
  });

  it('adds five pasted tasks in order with the row\'s owner and date, and stays open (AC-47-09)', async () => {
    const { onDataChange } = renderTree();
    await userEvent.click(tool('Add task to Search literature'));
    const title = screen.getByRole('textbox', { name: 'New task title' });
    expect(title).toHaveFocus();
    await userEvent.paste('- Search PubMed\n- Search Google Scholar\n\n3. Save 15 articles\n4. Summarise findings\n5. Reference table');
    const confirm = screen.getByRole('group', { name: 'Add 5 tasks?' });
    expect(within(confirm).getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      'Search PubMed', 'Search Google Scholar', 'Save 15 articles', 'Summarise findings', 'Reference table',
    ]);
    await userEvent.click(within(confirm).getByRole('button', { name: 'Add 5' }));
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledTimes(5));
    expect(vi.mocked(taskApi.createTask).mock.calls.map(([, request]) => request.title)).toEqual([
      'Search PubMed', 'Search Google Scholar', 'Save 15 articles', 'Summarise findings', 'Reference table',
    ]);
    expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({
      stepId: 20, owner: 'Sok Dara', dueDate: '2027-03-31', priority: 'MEDIUM', status: 'NOT_STARTED',
    }), expect.any(String));
    expect(onDataChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('textbox', { name: 'New task title' })).toBeInTheDocument();
  });

  it('asks for a due date before adding pasted tasks when nothing above has one (AC-47-10)', async () => {
    renderTree({
      dream: { ...dream, targetDate: undefined }, goals: [{ ...note, targetDate: undefined }],
      steps: [{ ...literature, targetDate: undefined }], tasks: [],
    });
    await userEvent.click(tool('Add task to Search literature'));
    await userEvent.paste('One\nTwo\nThree\nFour\nFive');
    await userEvent.click(tool('Add 5'));
    expect(screen.getByRole('alert')).toHaveTextContent('Its step, goal and dream have no date, so choose a due date.');
    expect(taskApi.createTask).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText('Due date (optional)'), '2027-02-01');
    await userEvent.click(tool('Add 5'));
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledTimes(5));
    expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({ dueDate: '2027-02-01' }), expect.any(String));
  });

  it('adds pasted steps in sequence, and says how far it got when one fails', async () => {
    vi.mocked(stepApi.createStep).mockResolvedValueOnce(undefined as never).mockRejectedValueOnce(new Error('Owner is required.'));
    renderTree();
    await userEvent.click(tool('Add step to Prepare one concept note'));
    await userEvent.paste('Define the gap\nDraft methods\nReview with mentor');
    await userEvent.click(tool('Add 3'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Added 1 of 3. Owner is required.');
    expect(stepApi.createStep).toHaveBeenNthCalledWith(1, 'token', expect.objectContaining({ title: 'Define the gap', sequenceNumber: 3 }), expect.any(String));
    expect(stepApi.createStep).toHaveBeenNthCalledWith(2, 'token', expect.objectContaining({ title: 'Draft methods', sequenceNumber: 4 }), expect.any(String));
    // What was left is still offered.
    expect(screen.getByRole('group', { name: 'Add 2 steps?' })).toBeInTheDocument();
  });

  it('opens the add-task row with N on a step, and closes it with Esc (AC-47-11)', async () => {
    renderTree();
    item('Search literature').focus();
    await userEvent.keyboard('n');
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'New task title' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('textbox', { name: 'New task title' })).not.toBeInTheDocument();
    await waitFor(() => expect(item('Search literature')).toHaveFocus());
  });

  it('starts the next add row with the last owner used in this dream (FR-47-11)', async () => {
    renderTree();
    await userEvent.click(tool('Add task to Write rationale'));
    const owner = screen.getByRole('textbox', { name: 'Owner' });
    await userEvent.clear(owner);
    await userEvent.type(owner, 'Chan Vanna');
    await userEvent.type(screen.getByRole('textbox', { name: 'New task title' }), 'Write two pages{Enter}');
    await waitFor(() => expect(taskApi.createTask).toHaveBeenCalledWith('token', expect.objectContaining({ owner: 'Chan Vanna' }), expect.any(String)));
    await userEvent.click(tool('Add step to Learn AI research tools'));
    expect(screen.getByRole('textbox', { name: 'Step owner' })).toHaveValue('Chan Vanna');
  });

  it('opens Edit in the record drawer, with ?open= in the address (AC-47-12)', async () => {
    renderTree();
    await userEvent.click(within(item('Book the venue')).getByRole('button', { name: 'Task actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(await screen.findByText('Detail of task 30')).toBeInTheDocument();
  });

  it('keeps a failed status change on its row with the reason and Try again (AC-47-13)', async () => {
    vi.mocked(stepApi.updateStepStatus).mockRejectedValueOnce(new Error('Tasks are still open.'));
    renderTree();
    await userEvent.click(screen.getByRole('combobox', { name: 'Status of Search literature' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Completed' }));
    const row = within(item('Search literature'));
    expect(await row.findByRole('alert')).toHaveTextContent('Tasks are still open.');
    // The row still shows the saved status; nothing shows above the Tree.
    expect(row.getByRole('combobox', { name: 'Status of Search literature' })).toHaveTextContent('Not started');
    expect(document.querySelector('.map-error')).toBeNull();
    await userEvent.click(row.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(stepApi.updateStepStatus).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(row.queryByRole('alert')).not.toBeInTheDocument());
    expect(row.getByText('Saved')).toBeInTheDocument();
  });

  it('shows and announces Saved after a rename (AC-47-14)', async () => {
    vi.mocked(stepApi.updateStep).mockResolvedValue(literature);
    renderTree();
    item('Search literature').focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.type(screen.getByRole('textbox', { name: 'Rename' }), ' (PubMed first){Enter}');
    expect(stepApi.updateStep).toHaveBeenCalledWith('token', 20, expect.objectContaining({ title: 'Search literature (PubMed first)' }));
    expect(await within(item('Search literature')).findByText('Saved')).toBeInTheDocument();
    expect(screen.getAllByRole('status').some((region) => region.textContent === 'Saved')).toBe(true);
  });

  it('archives two ticked tasks in Select mode; leaving Select clears the ticks (AC-47-17)', async () => {
    renderTree();
    await inView('Select');
    expect(isOn('Select')).toBe(true);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Book the venue' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Draft the outline' }));
    await userEvent.click(tool('Archive selected (2)'));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(taskApi.archiveTask).toHaveBeenCalledTimes(2));

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Ask the library' }));
    await userEvent.click(tool('Done'));
    expect(isOn('Select')).toBe(false);
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
  });

  it('answers the new keys: / finds, S selects, - closes all, * opens all below (FR-47-16)', async () => {
    renderTree();
    item('Prepare one concept note').focus();
    await userEvent.keyboard('/');
    expect(screen.getByRole('searchbox', { name: 'Find in plan (title, code or owner)' })).toHaveFocus();
    item('Prepare one concept note').focus();
    await userEvent.keyboard('s');
    expect(isOn('Select')).toBe(true);
    await userEvent.keyboard('-');
    expect(shown('Prepare one concept note')).toBe(false);
    expect(item('Become a researcher')).toHaveFocus();
    await userEvent.keyboard('*');
    expect(shown('Book the venue')).toBe(true);
  });

  it('keeps help closed at first; a line names the key until it was opened once (FR-47-15, FR-101-20)', async () => {
    localStorage.removeItem('vms-map-help-seen');
    const { unmount } = renderTree();
    expect(screen.queryByRole('region', { name: 'Tree help' })).not.toBeInTheDocument();
    expect(tool('Press ? for the keys')).toBeInTheDocument();
    item('Prepare one concept note').focus();
    await userEvent.keyboard('?');
    const help = screen.getByRole('region', { name: 'Tree help' });
    await waitFor(() => expect(tool('Close help')).toHaveFocus());
    expect(screen.queryByRole('button', { name: 'Press ? for the keys' })).not.toBeInTheDocument();
    expect(within(help).getByText('Find in plan')).toBeInTheDocument();
    expect(within(help).getByRole('list', { name: 'Progress colours' })).toBeInTheDocument();
    await userEvent.click(tool('Close help'));
    expect(screen.queryByRole('region', { name: 'Tree help' })).not.toBeInTheDocument();
    expect(tool('View')).toHaveFocus();
    unmount();
    renderTree();
    expect(screen.queryByRole('region', { name: 'Tree help' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Press ? for the keys' })).not.toBeInTheDocument();
    await inView('Tree help');
    expect(screen.getByRole('region', { name: 'Tree help' })).toBeInTheDocument();
  });

  describe('the first visit (V101 FR-101-21, D-101-5)', () => {
    const many = (count: number) => Array.from({ length: count }, (_, n) => aTask({
      id: 100 + n, stepId: n % 2 ? 21 : 20, title: `Task number ${n}`, code: `T-${100 + n}`, sortOrder: n,
      dueDate: n === 0 ? '2026-12-01' : '2027-02-01', status: n === 2 ? 'BLOCKED' : 'NOT_STARTED',
    }));

    it('shows everything up to 15 tasks', () => {
      renderTree({ tasks: many(15) });
      expect(shown('Task number 0')).toBe(true);
    });

    it('shows goals and steps for more, with what is in each step, and remembers what was opened', async () => {
      const { unmount } = renderTree({ tasks: many(16) });
      expect(shown('Search literature')).toBe(true);
      expect(shown('Task number 0')).toBe(false);
      const step = within(item('Search literature'));
      expect(step.getByText('8 tasks')).toBeInTheDocument();
      expect(step.getByText('1 late')).toBeInTheDocument();
      expect(step.getByText('1 blocked')).toBeInTheDocument();
      item('Search literature').focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(shown('Task number 0')).toBe(true);
      expect(within(item('Search literature')).queryByText('8 tasks')).not.toBeInTheDocument();
      unmount();
      renderTree({ tasks: many(16) });
      expect(shown('Task number 0')).toBe(true);
      expect(shown('Task number 1')).toBe(false);
    });
  });

  it('folds the toolbar into Filters and ⋯ on a phone (FR-47-18)', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width:600px'), media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    renderTree();
    expect(screen.getByRole('searchbox', { name: 'Find in plan (title, code or owner)' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Needs attention' })).not.toBeInTheDocument();
    await userEvent.click(tool('Filters'));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: /Needs attention/ }));
    await userEvent.keyboard('{Escape}');
    expect(tool('Filters (1)')).toBeInTheDocument();
    expect(shown('Draft the outline')).toBe(false);
    await userEvent.click(tool('More tree tools'));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Select' }));
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(0);
  });
});
