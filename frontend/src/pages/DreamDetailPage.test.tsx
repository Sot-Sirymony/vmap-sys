import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as archiveApi from '../api/archiveApi';
import { anImpact, counts, mockArchiveApi } from '../test/archive';
import * as aiApi from '../api/aiApi';
import * as aiPlanApi from '../api/aiPlanApi';
import * as communicationApi from '../api/communicationApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as partnerApi from '../api/partnerApi';
import * as planApi from '../api/planApi';
import * as planShareApi from '../api/planShareApi';
import * as reviewApi from '../api/reviewApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aStep, aTask, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import { DreamDetailPage } from './DreamDetailPage';

// V134: no money and no early warnings, unless a test is about them.
vi.mock('../api/moneyApi', async () => {
  const { aCost, aMoney } = await import('../test/money');
  return { getDreamMoney: vi.fn(async () => aMoney()), getStepCost: vi.fn(async () => aCost()), listEarlyWarnings: vi.fn(async () => []) };
});
vi.mock('../api/archiveApi');
vi.mock('../api/aiApi');
vi.mock('../api/aiPlanApi');
vi.mock('../api/communicationApi');
vi.mock('../api/planApi');
vi.mock('../api/reviewApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/partnerApi');
vi.mock('../api/planShareApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const areas = [aVisionArea({ id: 1, name: 'Career' }), aVisionArea({ id: 2, name: 'Health' })];
const researcher = aDream({ id: 1, visionAreaId: 1, title: 'Become a researcher', whyImportant: 'Help my community', createdAt: '2026-10-01T00:00:00Z' });
const marathon = aDream({ id: 2, visionAreaId: 2, title: 'Run a marathon', moonshot: true, createdAt: '2026-10-01T00:00:00Z' });

/** V101: how the plan is shown is in one View menu. */
const inView = async (name: string) => {
  await userEvent.click(await screen.findByRole('button', { name: 'View' }));
  return screen.findByRole('menuitemcheckbox', { name });
};

function renderMap(route: string) {
  return renderPage(<DreamDetailPage />, { route, path: route.startsWith('/dreams/') ? '/dreams/:dreamId' : '/vision-map' });
}

describe('DreamDetailPage (CLAUDE.md page 4: the Vision Map)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    localStorage.clear();
    answerEmptyLists([aiPlanApi, communicationApi, dreamApi, goalApi, partnerApi, planApi, planShareApi, reviewApi, stepApi, taskApi, visionAreaApi], ['listPartners', 'listCommunicationMessages']);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 });
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue(areas);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([researcher, marathon]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 10, dreamId: 1, title: 'Prepare one concept note' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 20, goalId: 10, title: 'Search literature' })]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([aTask({ id: 30, stepId: 20, title: 'Search PubMed' })]);
  });

  it('shows every dream at a glance with its goal, step and task counts', async () => {
    renderMap('/vision-map');
    expect(await screen.findByText('Become a researcher')).toBeInTheDocument();
    expect(screen.getByText('1 goal · 1 step · 1 task')).toBeInTheDocument();
    expect(screen.getByText('No goals yet — open to add the first')).toBeInTheDocument();
    expect(screen.getByLabelText('Moonshot')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Run a marathon'));
    expect(currentLocation()).toBe('/dreams/2');
  });

  describe('?show= brings one item into view (V115, FR-115-17)', () => {
    const row = () => screen.getByText('Search PubMed').closest('[role="treeitem"]');

    it('opens the tree, also when the Timeline was used last, and leaves the address as it is', async () => {
      localStorage.setItem('vision-map:dream-view', JSON.stringify('timeline'));
      localStorage.setItem('vms-map-collapsed-1', JSON.stringify(['g10', 's20']));
      renderMap('/dreams/1?show=task-30');
      await waitFor(() => expect(row()).toHaveFocus());
      expect(row()).toHaveClass('map-row--shown');
      expect(currentLocation()).toBe('/dreams/1?show=task-30');
    });

    it('goes to the dream the item is in now', async () => {
      renderMap('/dreams/2?show=step-20');
      await waitFor(() => expect(currentLocation()).toBe('/dreams/1?show=step-20'));
      expect(await screen.findByText('Search literature')).toBeInTheDocument();
    });

    it('looks among the archived ones when it is not there, once', async () => {
      renderMap('/dreams/1?show=goal-99');
      await waitFor(() => expect(goalApi.listGoals).toHaveBeenLastCalledWith(expect.anything(), true));
      expect(goalApi.listGoals).toHaveBeenCalledTimes(2);
    });
  });

  it('shows the dreams as a table, kept for next time (V38.16)', async () => {
    renderMap('/vision-map');
    await screen.findByText('Become a researcher');
    await userEvent.click(screen.getByRole('button', { name: 'Table' }));
    expect(currentLocation()).toBe('/vision-map?view=table');
    const table = await screen.findByRole('table');
    expect(within(table).getByRole('columnheader', { name: /Dream/ })).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: /Vision Area/ })).toBeInTheDocument();
    const row = within(table).getByRole('link', { name: 'Become a researcher' }).closest('tr') as HTMLElement;
    expect(within(row).getByText('Career')).toBeInTheDocument();
    // 1 goal, 1 step, 1 task.
    expect(within(row).getAllByText('1')).toHaveLength(3);
    expect(within(row).getByRole('button', { name: 'Actions for Become a researcher' })).toBeInTheDocument();
    expect(localStorage.getItem('vision-map:overview-view')).toContain('table');

    await userEvent.click(within(table).getByRole('link', { name: 'Run a marathon' }));
    expect(currentLocation()).toBe('/dreams/2');
  });

  it('says why a card is hidden under it, not in the corner over the title (V102.4)', async () => {
    localStorage.setItem('vms-show-hidden-map', 'true');
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      { ...researcher, hiddenBy: { kind: 'VISION_AREA', id: 1, code: 'VA-001', title: 'Career' } },
      { ...marathon, hidden: true, hiddenBy: { kind: 'DREAM', id: 2, code: marathon.code, title: marathon.title } },
    ]);
    renderMap('/vision-map');
    const byParent = (await screen.findByText('Become a researcher')).closest('.map-overview-card') as HTMLElement;
    const own = screen.getByText('Run a marathon').closest('.map-overview-card') as HTMLElement;

    const corner = byParent.querySelector('.map-overview-card__actions') as HTMLElement;
    expect(within(corner).queryByText('Hidden with vision area VA-001')).not.toBeInTheDocument();
    const below = byParent.querySelector('.map-overview-card__hidden') as HTMLElement;
    expect(within(below).getByText('Hidden with vision area VA-001')).toBeInTheDocument();
    expect(within(below).getByRole('button', { name: 'Show vision area VA-001' })).toBeInTheDocument();

    expect(within(own).getByRole('button', { name: 'Show Run a marathon' })).toBeInTheDocument();
    expect(within(own.querySelector('.map-overview-card__hidden') as HTMLElement).getByText('Hidden')).toBeInTheDocument();
  });

  describe('dream card actions (V38.7)', () => {
    it('opens, edits and creates dreams from the overview', async () => {
      renderMap('/vision-map?visionAreaId=1');
      await screen.findByText('Become a researcher');
      await userEvent.click(screen.getByRole('button', { name: 'Actions for Become a researcher' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
      // V38.14: the edit form opens on the overview; the dream's map is not opened.
      const dialog = await screen.findByRole('dialog', { name: 'Edit Dream' });
      expect(currentLocation()).toBe('/vision-map?visionAreaId=1');
      expect(screen.queryByRole('tree')).not.toBeInTheDocument();

      vi.mocked(dreamApi.updateDream).mockResolvedValue({ ...researcher, title: 'Become a lead researcher' });
      const title = within(dialog).getByRole('textbox', { name: 'Title' });
      expect(title).toHaveValue('Become a researcher');
      await userEvent.clear(title);
      await userEvent.type(title, 'Become a lead researcher');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
      await waitFor(() => expect(dreamApi.updateDream).toHaveBeenCalledWith('token', 1,
        expect.objectContaining({ title: 'Become a lead researcher', visionAreaId: 1 })));
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit Dream' })).not.toBeInTheDocument());
      expect(currentLocation()).toBe('/vision-map?visionAreaId=1');
    });

    it('creates a new dream in the chosen vision area without leaving the Vision Map (V38.8)', async () => {
      const created = aDream({ id: 7, visionAreaId: 1, title: 'Write a book', createdAt: '2026-12-01T00:00:00Z' });
      vi.mocked(dreamApi.createDream).mockResolvedValue(created);
      renderMap('/vision-map?visionAreaId=1');
      await screen.findByText('Become a researcher');
      await userEvent.click(screen.getByRole('button', { name: 'New dream' }));
      const dialog = await screen.findByRole('dialog', { name: 'New dream — the what' });
      expect(currentLocation()).toBe('/vision-map?visionAreaId=1');
      // Only the Dreams page has the flat form, so the guide offers no skip here.
      expect(within(dialog).queryByRole('button', { name: 'Skip the guide' })).not.toBeInTheDocument();
      expect(within(dialog).getByRole('combobox', { name: 'Which area of life or work does this belong to?' })).toHaveTextContent('Career');

      await userEvent.type(within(dialog).getByRole('textbox', { name: /What exactly do you want to achieve/ }), 'Write a book');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Continue' }));
      await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Continue' }));
      vi.mocked(dreamApi.listDreams).mockResolvedValue([researcher, marathon, created]);
      await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Create dream' }));
      await waitFor(() => expect(dreamApi.createDream).toHaveBeenCalledWith('token', expect.objectContaining({ title: 'Write a book', visionAreaId: 1 }), expect.any(String)));

      await userEvent.click(within(await screen.findByRole('dialog', { name: 'Break it into goals' })).getByRole('button', { name: 'Done' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(currentLocation()).toBe('/vision-map?visionAreaId=1');
      expect(await screen.findByText('Write a book')).toBeInTheDocument();
    });

    it('opens a dream from its menu', async () => {
      renderMap('/vision-map');
      await screen.findByText('Become a researcher');
      await userEvent.click(screen.getByRole('button', { name: 'Actions for Run a marathon' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Open' }));
      await waitFor(() => expect(currentLocation()).toBe('/dreams/2'));
    });

    it('adds a goal to a dream without leaving the overview', async () => {
      vi.mocked(goalApi.createGoal).mockResolvedValue(aGoal({ id: 11, dreamId: 2, title: 'Run 10 km' }));
      renderMap('/vision-map');
      await screen.findByText('Run a marathon');
      await userEvent.click(screen.getByRole('button', { name: 'Actions for Run a marathon' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Add goal' }));
      const dialog = await screen.findByRole('dialog');
      expect(dialog).toHaveTextContent('Run a marathon');
      expect(currentLocation()).toBe('/vision-map');
    });

    it('archives a dream after saying what goes with it, then restores and deletes an archived one', async () => {
      vi.mocked(dreamApi.getDreamArchiveImpact).mockResolvedValue({ goals: 1, steps: 1, tasks: 1 } as never);
      vi.mocked(dreamApi.archiveDream).mockResolvedValue(undefined as never);
      renderMap('/vision-map');
      await screen.findByText('Become a researcher');
      await userEvent.click(screen.getByRole('button', { name: 'Actions for Become a researcher' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }));
      const confirm = await screen.findByRole('dialog');
      expect(await within(confirm).findByText(/also archives 1 goal, 1 step and 1 task/)).toBeInTheDocument();
      await userEvent.click(within(confirm).getByRole('button', { name: 'Archive' }));
      await waitFor(() => expect(dreamApi.archiveDream).toHaveBeenCalledWith('token', 1));
      expect(dreamApi.listDreams).toHaveBeenCalledTimes(2);
    });

    it('restores or deletes an archived dream for good', async () => {
      const archived = aDream({ id: 3, visionAreaId: 1, title: 'Old dream', archived: true, createdAt: '2026-10-01T00:00:00Z' });
      vi.mocked(dreamApi.listDreams).mockResolvedValue([researcher, archived]);
      vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact({ everythingBelow: counts({ goals: 2, tasks: 1 }) }));
      vi.mocked(dreamApi.permanentlyDeleteDream).mockResolvedValue(undefined as never);
      renderMap('/vision-map');
      await screen.findByText(/Old dream/);
      await userEvent.click(screen.getByRole('button', { name: 'Actions for Old dream' }));
      expect(screen.queryByRole('menuitem', { name: 'Edit' })).not.toBeInTheDocument();
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Restore' }));
      await waitFor(() => expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'DREAM', id: 3 }] }));

      await userEvent.click(screen.getByRole('button', { name: 'Actions for Old dream' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete permanently' }));
      const confirm = await screen.findByRole('dialog');
      await waitFor(() => expect(confirm).toHaveTextContent(
        'Delete "Old dream" for good? 2 goals and 1 task under it are deleted too, archived ones included. This cannot be undone.'));
      const confirmButton = within(confirm).getAllByRole('button').find((button) => /Delete/.test(button.textContent ?? '')) as HTMLElement;
      await userEvent.click(confirmButton);
      await waitFor(() => expect(dreamApi.permanentlyDeleteDream).toHaveBeenCalledWith('token', 3));
    });

    it('shows why a card action failed', async () => {
      vi.mocked(dreamApi.getDreamArchiveImpact).mockResolvedValue({ goals: 0, steps: 0, tasks: 0 } as never);
      vi.mocked(dreamApi.archiveDream).mockRejectedValue(new Error('Dream not found'));
      renderMap('/vision-map');
      await screen.findByText('Become a researcher');
      await userEvent.click(screen.getByRole('button', { name: 'Actions for Become a researcher' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }));
      const confirm = await screen.findByRole('dialog');
      await userEvent.click(within(confirm).getByRole('button', { name: 'Archive' }));
      expect(await screen.findByText('Dream not found')).toBeInTheDocument();
    });
  });

  it('opens one dream as a tree from area to tasks, with the plan tools beside it', async () => {
    renderMap('/dreams/1');
    expect(await screen.findByRole('tree', { name: 'Vision map for Become a researcher' })).toBeInTheDocument();
    const tree = within(screen.getByRole('tree'));
    expect(tree.getByText('Prepare one concept note')).toBeInTheDocument();
    expect(tree.getByText('Search literature')).toBeInTheDocument();
    expect(tree.getByText('Search PubMed')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All dreams' })).toHaveAttribute('href', '/vision-map');
    expect(screen.getByText('Commit to this dream')).toBeInTheDocument();
    expect(screen.getByText('Share with a partner')).toBeInTheDocument();
    // V35 (D-35-8): the checklist sits beside the builder.
    expect(screen.getByRole('link', { name: 'Plan checklist' })).toHaveAttribute('href', '/plan?dreamId=1');
    await userEvent.click(screen.getByRole('button', { name: 'Build my plan' }));
    expect(currentLocation()).toBe('/dreams/1/build');
  });

  it('keeps the plan assistant hidden until the user turns it on, and remembers the choice', async () => {
    renderMap('/dreams/1');
    await screen.findByRole('tree', { name: 'Vision map for Become a researcher' });
    expect(screen.queryByText('AI suggestions')).not.toBeInTheDocument();
    // The rest of the dream's tools stay.
    expect(screen.getByText('Commit to this dream')).toBeInTheDocument();

    const toggle = await inView('Show assistant');
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(toggle);
    expect(await screen.findByText('AI suggestions')).toBeInTheDocument();
    expect(await inView('Show assistant')).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard('{Escape}');
    expect(localStorage.getItem('vision-map:assistant-on')).toBe('true');

    await userEvent.click(await screen.findByRole('button', { name: 'Turn off: Show assistant' }));
    expect(screen.queryByText('AI suggestions')).not.toBeInTheDocument();
    expect(localStorage.getItem('vision-map:assistant-on')).toBe('false');
  });

  it('hides the Dream panel on a wide screen until the user shows it, and remembers it for that dream', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('min-width:1200px'), media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    try {
      // An assistant turned on earlier stays with the hidden panel.
      localStorage.setItem('vision-map:assistant-on', 'true');
      const first = renderMap('/dreams/1');
      expect(await inView('Show dream panel')).toHaveAttribute('aria-checked', 'false');
      expect(screen.queryByRole('complementary', { name: 'Dream panel' })).not.toBeInTheDocument();
      expect(screen.queryByText('Commit to this dream')).not.toBeInTheDocument();

      // Show assistant opens the panel, so the assistant can be seen.
      await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Show assistant' }));
      const panel = await screen.findByRole('complementary', { name: 'Dream panel' });
      expect(within(panel).getByText('Commit to this dream')).toBeInTheDocument();
      expect(await within(panel).findByText('AI suggestions')).toBeInTheDocument();
      first.unmount();

      renderMap('/dreams/1');
      await userEvent.click(await inView('Show dream panel'));
      expect(screen.queryByRole('complementary', { name: 'Dream panel' })).not.toBeInTheDocument();
      await userEvent.click(await inView('Show dream panel'));
      expect(await screen.findByRole('complementary', { name: 'Dream panel' })).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('puts the tree first on a phone, with the dream cards and page filters one tap away (BRD 85, FR-85-07 to FR-85-10)', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width:600px') || query.includes('max-width: 599.95px') || query.includes('pointer: coarse'),
      media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    try {
      renderMap('/dreams/1');
      await screen.findByRole('tree', { name: 'Vision map for Become a researcher' });
      // The dream cards wait behind Dream details.
      expect(screen.queryByText('Commit to this dream')).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Dream details' }));
      const sheet = await screen.findByRole('dialog', { name: 'Dream details' });
      expect(within(sheet).getByText('Commit to this dream')).toBeInTheDocument();
      await userEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Dream details' })).not.toBeInTheDocument());

      // Priority, Status and Show archived are in the tree's Filters.
      await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
      await userEvent.click(screen.getByRole('menuitemradio', { name: /High/ }));
      await userEvent.click(screen.getByRole('menuitemradio', { name: /^Completed/ }));
      await userEvent.click(screen.getByRole('menuitemcheckbox', { name: /Show archived/ }));
      await userEvent.keyboard('{Escape}');
      expect(screen.getByRole('button', { name: /^Filters \(\d\)/ })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /^Filters/ }));
      await userEvent.click(screen.getByRole('menuitemradio', { name: /Any priority/ }));
      await userEvent.click(screen.getByRole('menuitemradio', { name: /Any status/ }));
      await userEvent.keyboard('{Escape}');

      // Show assistant is a tree tool; it opens the dream cards with the assistant.
      await userEvent.click(screen.getByRole('button', { name: 'More tree tools' }));
      await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Show assistant' }));
      expect(await screen.findByRole('dialog', { name: 'Dream details' })).toBeInTheDocument();
      expect(localStorage.getItem('vision-map:assistant-on')).toBe('true');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('switches to another dream from the picker', async () => {
    renderMap('/dreams/1');
    await screen.findByRole('tree');
    // V122 (FR-122-02): the title in the dream card opens the list.
    await userEvent.click(screen.getByRole('button', { name: /choose another dream$/ }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Run a marathon' }));
    expect(currentLocation()).toBe('/dreams/2');
  });

  it('jumps to a dream in the chosen vision area when the open one is not in it', async () => {
    renderMap('/dreams/1?visionAreaId=2');
    await waitFor(() => expect(currentLocation()).toBe('/dreams/2?visionAreaId=2'));
  });

  it('says so when a vision area has no dreams, or a dream does not exist', async () => {
    const first = renderMap('/vision-map?visionAreaId=9');
    expect(await screen.findByText('No dreams in this vision area yet.')).toBeInTheDocument();
    first.unmount();
    renderMap('/dreams/99');
    expect(await screen.findByText('No dream selected.')).toBeInTheDocument();
  });

  it('invites a new participant to create the first dream', async () => {
    vi.mocked(dreamApi.listDreams).mockResolvedValue([]);
    renderMap('/vision-map');
    expect(await screen.findByText('No dreams on the map yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create your first dream' }));
    // V99 (FR-99-16): the first dream starts in the guide.
    expect(currentLocation()).toBe('/plan/new');
  });

  it('shows why the map could not load', async () => {
    vi.mocked(goalApi.listGoals).mockRejectedValue(new Error('Server is down.'));
    renderMap('/dreams/1');
    expect(await screen.findByText('Server is down.')).toBeInTheDocument();
  });

  it('narrows the tree by priority and status', async () => {
    renderMap('/dreams/1?status=COMPLETED');
    expect(await screen.findByRole('tree')).toBeInTheDocument();
    expect(within(screen.getByRole('tree')).queryByText('Search PubMed')).not.toBeInTheDocument();
  });

  it('switches a dream to the timeline and back, and remembers the choice (TL-FR-01, TL-FR-04)', async () => {
    renderMap('/dreams/1');
    await screen.findByRole('tree');

    await userEvent.click(screen.getByRole('link', { name: 'Timeline' }));
    expect(currentLocation()).toBe('/dreams/1?view=timeline');
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of Become a researcher' }));
    expect(timeline.getByRole('button', { name: /^Goal G-001 Prepare one concept note/ })).toBeInTheDocument();
    expect(timeline.getByRole('button', { name: /^Step S-001 Search literature/ })).toBeInTheDocument();
    // V124 (FR-124-10): open down to the tasks, as on the Map.
    expect(timeline.getByRole('button', { name: /^Task T-001 Search PubMed/ })).toBeInTheDocument();
    expect(localStorage.getItem('vision-map:dream-view')).toBe('"timeline"');

    await userEvent.click(screen.getByRole('link', { name: 'Map' }));
    expect(currentLocation()).toBe('/dreams/1');
    expect(screen.getByRole('tree')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Timeline of Become a researcher' })).not.toBeInTheDocument();
  });

  it('opens the same record drawer as the tree when a timeline bar is chosen (TL-FR-27, FR-47-12)', async () => {
    renderMap('/dreams/1?view=timeline');
    const timeline = within(await screen.findByRole('region', { name: 'Timeline of Become a researcher' }));

    await userEvent.click(timeline.getByRole('button', { name: /^Goal G-001 Prepare one concept note/ }));

    // The drawer loads its record first; CI runners are slower than the 1 s default wait.
    const drawer = await screen.findByRole('dialog', {}, { timeout: 5000 });
    expect(await within(drawer).findByRole('heading', { name: 'Prepare one concept note' }, { timeout: 5000 })).toBeInTheDocument();
    expect(currentLocation()).toBe('/dreams/1?view=timeline&open=10&openKind=goal');
  });

  it('offers only Cards and Table on the overview; a stored Timeline choice points to the Timeline tab (FR-49-01, R-02)', async () => {
    localStorage.setItem('vision-map:overview-view', '"timeline"');
    renderMap('/vision-map');
    await screen.findByText('Become a researcher');

    const views = within(screen.getByRole('group', { name: 'How to show your dreams' }));
    expect(views.getAllByRole('button').map((button) => button.textContent)).toEqual(['Cards', 'Table']);
    expect(screen.queryByRole('region', { name: 'Timeline of all dreams' })).not.toBeInTheDocument();
    expect(screen.getByText(/Every dream on one calendar is now on the Timeline tab/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the Timeline' })).toHaveAttribute('href', '/vision-map/timeline');

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText(/Every dream on one calendar/)).not.toBeInTheDocument();
    expect(localStorage.getItem('vision-map:overview-view')).toBe('"cards"');
  });

  it('opens the Timeline tab from a dream’s Timeline, focused on that dream (TL-FR-03, FR-49-01)', async () => {
    renderMap('/dreams/1');
    await screen.findByRole('tree');
    await userEvent.click(screen.getByRole('link', { name: 'Timeline' }));
    // V124 (FR-124-01, FR-124-03): the dream card stands above the Timeline too; its title leads to all dreams.
    await userEvent.click(await screen.findByRole('button', { name: 'Needs attention' }));
    await userEvent.click(screen.getByRole('button', { name: 'Become a researcher: choose another dream' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'All dreams' }));
    expect(currentLocation()).toBe('/vision-map/timeline?focus=1&quick=attention');
  });

  it('keeps Find, the quick filters and the density between Map and Timeline (FR-124-30, AC-124-12)', async () => {
    renderMap('/dreams/1');
    await screen.findByRole('tree');
    await userEvent.type(screen.getByRole('searchbox'), 'pubmed');
    await userEvent.click(screen.getByRole('button', { name: 'Needs attention' }));
    await userEvent.click(screen.getByRole('link', { name: 'Timeline' }));
    await screen.findByRole('region', { name: 'Timeline of Become a researcher' });
    expect(screen.queryByRole('tree')).not.toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveValue('pubmed');
    expect(screen.getByRole('button', { name: 'Needs attention' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('link', { name: 'Map' }));
    expect(screen.getByRole('searchbox')).toHaveValue('pubmed');
  });

  it('adds a goal from the card on the Timeline (FR-124-04)', async () => {
    renderMap('/dreams/1?view=timeline');
    await screen.findByRole('region', { name: 'Timeline of Become a researcher' });
    const card = screen.getByRole('group', { name: 'Become a researcher' });
    await userEvent.click(within(card).getByRole('button', { name: 'Add goal' }));
    expect(await screen.findByRole('dialog', { name: 'Add a goal · Become a researcher' })).toBeInTheDocument();
  });

  it('opens the record named in the link from a timeline bar, then forgets it (TL-FR-27)', async () => {
    renderMap('/dreams/1?view=timeline&edit=goal-10');
    // The page loads the plan, mounts the Tree, then opens the record the link names:
    // slower than the 1 s default wait on CI runners, so wait for the page first.
    await screen.findByRole('region', { name: 'Timeline of Become a researcher' }, { timeout: 5000 });
    const drawer = await screen.findByRole('dialog', {}, { timeout: 5000 });
    expect(await within(drawer).findByRole('heading', { name: 'Prepare one concept note' }, { timeout: 5000 })).toBeInTheDocument();
    await waitFor(() => expect(currentLocation()).toBe('/dreams/1?view=timeline&open=10&openKind=goal'), { timeout: 5000 });
  });

  describe('the plan comes first (V101 WP3)', () => {
    it('keeps the dream in view, and the page filters behind Filters with a chip for each (FR-101-18, FR-101-19)', async () => {
      renderMap('/dreams/1?priority=HIGH');
      const tools = within(await screen.findByRole('toolbar', { name: 'Tree tools' }));
      expect(tools.getAllByRole('button').map((button) => button.textContent?.trim()))
        .toEqual(['Needs attention', 'Due this week', 'Filters (1)', 'View']);
      expect(screen.getByRole('button', { name: /choose another dream$/ })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'All dreams' })).toHaveAttribute('href', '/vision-map?priority=HIGH');
      expect(screen.queryByRole('combobox', { name: 'Status' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Management report' })).not.toBeInTheDocument();

      await userEvent.click(tools.getByRole('button', { name: 'Filters (1)' }));
      const filters = within(await screen.findByRole('dialog', { name: 'Filters' }));
      expect(filters.getByRole('combobox', { name: 'Vision Area' })).toBeInTheDocument();
      await userEvent.click(filters.getByRole('combobox', { name: 'Status' }));
      await userEvent.click(await screen.findByRole('option', { name: 'Completed' }));
      expect(currentLocation()).toBe('/dreams/1?priority=HIGH&status=COMPLETED');
      await userEvent.click(filters.getByRole('checkbox', { name: 'Show archived' }));
      await waitFor(() => expect(goalApi.listGoals).toHaveBeenLastCalledWith('token', true));
      await userEvent.keyboard('{Escape}');

      await userEvent.click(await screen.findByRole('button', { name: 'Turn off: Priority: High' }));
      expect(currentLocation()).toBe('/dreams/1?status=COMPLETED');
      expect(screen.getByRole('button', { name: 'View' })).toHaveFocus();
      await userEvent.click(screen.getByRole('button', { name: 'Turn off: Status: Completed' }));
      await userEvent.click(screen.getByRole('button', { name: 'Turn off: Show archived' }));
      await waitFor(() => expect(screen.queryByRole('group', { name: 'Choices that are on' })).not.toBeInTheDocument());
    });

    it('moves to the dream picker when the chosen area opens another dream', async () => {
      renderMap('/dreams/1');
      await userEvent.click(await screen.findByRole('button', { name: 'Filters' }));
      await userEvent.click(await screen.findByRole('combobox', { name: 'Vision Area' }));
      await userEvent.click(await screen.findByRole('option', { name: 'Health' }));
      await waitFor(() => expect(currentLocation()).toBe('/dreams/2?visionAreaId=2'));
      expect(await screen.findByRole('button', { name: 'Turn off: Vision Area: Health' })).toBeInTheDocument();
    });

    it('offers each view once, as a tab of this dream (FR-101-22)', async () => {
      renderMap('/dreams/1?view=timeline');
      await screen.findByRole('region', { name: 'Timeline of Become a researcher' });
      const tabs = within(screen.getByRole('navigation', { name: 'Vision Map' }));
      expect(tabs.getByRole('link', { name: 'Timeline' })).toHaveAttribute('aria-current', 'page');
      expect(tabs.getByRole('link', { name: 'Map' })).toHaveAttribute('href', '/dreams/1?view=tree');
      expect(tabs.getByRole('link', { name: 'Management Report' })).toHaveAttribute('href', '/vision-map/report?dreamId=1');
      expect(screen.queryByRole('button', { name: 'Tree' })).not.toBeInTheDocument();
      // The filters and the assistant are also there on the timeline.
      expect(screen.getAllByRole('button', { name: 'Filters' }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('button', { name: 'View' }).length).toBeGreaterThan(0);
    });

    it('keeps Filters when the area has no dream, so it can be cleared', async () => {
      renderMap('/dreams/1?visionAreaId=9');
      expect(await screen.findByRole('button', { name: 'Filters (1)' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /^Turn off: Vision Area/ }));
      expect(await screen.findByRole('tree')).toBeInTheDocument();
    });
  });
});
