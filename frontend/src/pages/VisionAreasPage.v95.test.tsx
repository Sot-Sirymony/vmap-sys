import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as archiveApi from '../api/archiveApi';
import { aRestore, mockArchiveApi } from '../test/archive';
import * as aiApi from '../api/aiApi';
import * as aiPlanApi from '../api/aiPlanApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import { stubScreen } from '../test/screenSize';
import type { Dream, Goal, VisionArea } from '../types/vision';
import { VisionAreasPage } from './VisionAreasPage';

vi.mock('../api/archiveApi');
vi.mock('../api/aiApi');
vi.mock('../api/aiPlanApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

/** A date this many days from today, as the server sends it. */
function inDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const career = aVisionArea({ id: 1, code: 'VA-001', name: 'Career', visionStatement: 'I do work that helps people', sortOrder: 0 });
const health = aVisionArea({ id: 2, code: 'VA-002', name: 'Health', priority: 'MEDIUM', status: 'COMPLETED', sortOrder: 1 });
const family = aVisionArea({ id: 3, code: 'VA-003', name: 'Family', priority: 'LOW', sortOrder: 2 });
const oldArea = aVisionArea({ id: 9, code: 'VA-009', name: 'Old area', archived: true, status: 'ARCHIVED', sortOrder: null });
const halfArchived = aVisionArea({ id: 4, code: 'VA-004', name: 'Study', status: 'ARCHIVED', sortOrder: 3 });

const dreams = [
  aDream({ id: 11, visionAreaId: 1, targetDate: inDays(-5) }),
  aDream({ id: 12, visionAreaId: 1, targetDate: inDays(40) }),
  aDream({ id: 13, visionAreaId: 1, targetDate: inDays(-90), status: 'COMPLETED' }),
  aDream({ id: 21, visionAreaId: 2, targetDate: inDays(12) }),
];
const goals = [
  aGoal({ id: 1, dreamId: 11, progressPercent: 10 }), aGoal({ id: 2, dreamId: 12, progressPercent: 81 }),
  aGoal({ id: 3, dreamId: 21, progressPercent: 70 }),
];

const table = () => within(screen.getByRole('table'));
const row = (name: string) => table().getByText(name, { selector: '.area-dot-label' }).closest('tr') as HTMLElement;
const shownNames = () => screen.queryAllByText(/^(Career|Health|Family|Old area|Study)$/, { selector: '.area-dot-label' }).map((cell) => cell.textContent);
const loadedNumbers = () => screen.findByText('5 days overdue');

async function openRowMenu(scope: HTMLElement) {
  await userEvent.click(within(scope).getByRole('button', { name: 'Vision area actions' }));
}

/** The server's lists, which a test changes the way an action would. */
let server: { areas: VisionArea[]; dreams: Dream[]; goals: Goal[] };

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mockArchiveApi();
  answerEmptyLists([aiPlanApi, dreamApi, goalApi, stepApi, taskApi, visionAreaApi]);
  server = { areas: [career, health, family], dreams, goals };
  vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 });
  vi.mocked(visionAreaApi.listVisionAreas).mockImplementation(async (_token, includeArchived) => server.areas.filter((area) => includeArchived || !area.archived));
  vi.mocked(dreamApi.listDreams).mockImplementation(async () => server.dreams);
  vi.mocked(goalApi.listGoals).mockImplementation(async () => server.goals);
  vi.mocked(visionAreaApi.getVisionAreaArchiveImpact).mockResolvedValue({ dreams: 3, goals: 2, steps: 0, tasks: 0 } as never);
  vi.mocked(visionAreaApi.updateVisionArea).mockResolvedValue(career);
  vi.mocked(visionAreaApi.updateVisionAreaStatus).mockResolvedValue(career);
  vi.mocked(visionAreaApi.reorderVisionAreas).mockResolvedValue(undefined);
});

afterEach(() => vi.unstubAllGlobals());

/** The first tag above the list: how many areas there are. */
const total = () => screen.getByRole('group', { name: 'Quick filters' }).firstElementChild;

describe('Vision Areas table (V95 WP1, WP2)', () => {
  it('shows dreams with their goals, progress and the next target of each area', async () => {
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    const careerRow = within(row('Career'));
    expect(careerRow.getByText('3')).toBeInTheDocument();
    expect(careerRow.getByText('2 goals')).toBeInTheDocument();
    // (10 + 81) / 2 = 45.5, rounded half up as on the Dashboard.
    expect(careerRow.getByText('46%')).toBeInTheDocument();
    expect(careerRow.getByRole('progressbar', { name: '46% done' })).toBeInTheDocument();
    expect(careerRow.getByText('5 days overdue')).toHaveClass('date-overdue');
    const healthRow = within(row('Health'));
    expect(healthRow.getByText('1 goal')).toBeInTheDocument();
    expect(healthRow.getByText('in 12 days')).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(
      ['', 'Order', 'Code', 'Vision area', 'Priority', 'Rank', 'Status', 'Dreams', 'Progress', 'Next target', 'Action']);
  });

  it('opens the area’s window from its name (V142)', async () => {
    renderPage(<VisionAreasPage />, { route: '/vision-areas' });
    await userEvent.click(await screen.findByRole('link', { name: 'Career' }));
    expect(await within(await screen.findByRole('dialog', { name: 'Vision Area' })).findByRole('button', { name: 'Edit Name: Career' })).toBeVisible();
    expect(currentLocation()).toBe('/vision-areas?open=1&openKind=area');
  });

  it('shows the vision statement under the name, in full in a tooltip that opens from the keyboard', async () => {
    renderPage(<VisionAreasPage />);
    const statement = await screen.findByText('I do work that helps people');
    expect(statement).toHaveClass('area-statement');
    act(() => statement.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('I do work that helps people');
    expect(row('Health').querySelector('.area-statement')).toBeNull();
  });

  it('offers Add dream, "—" for progress and "—" for the date of an area without dreams', async () => {
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    const familyRow = within(row('Family'));
    expect(familyRow.getByText('0')).toBeInTheDocument();
    expect(familyRow.queryByText('0%')).not.toBeInTheDocument();
    // Rank, progress and next target.
    expect(familyRow.getAllByText('—')).toHaveLength(3);
    await userEvent.click(familyRow.getByRole('link', { name: 'Add dream: Family' }));
    expect(currentLocation()).toBe('/dreams?create=dream&parent=3');
  });

  it('sorts by the new columns, with "—" last both ways', async () => {
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    const sortBy = (name: string) => userEvent.click(table().getByRole('button', { name }));
    await sortBy('Progress');
    expect(shownNames()).toEqual(['Career', 'Health', 'Family']);
    await sortBy('Progress');
    expect(shownNames()).toEqual(['Health', 'Career', 'Family']);
    await sortBy('Next target');
    expect(shownNames()).toEqual(['Career', 'Health', 'Family']);
    await sortBy('Next target');
    expect(shownNames()).toEqual(['Health', 'Career', 'Family']);
    await sortBy('Dreams');
    expect(shownNames()).toEqual(['Family', 'Health', 'Career']);
  });

  it('keeps an archived area out of the order: "—" numbers, last in both directions', async () => {
    server.areas = [oldArea, career, health, family];
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await screen.findByText('Old area', { selector: '.area-dot-label' });
    // Order, rank, dreams, progress and next target.
    expect(within(row('Old area')).getAllByText('—')).toHaveLength(5);
    expect(shownNames().at(-1)).toBe('Old area');
    await userEvent.click(table().getByRole('button', { name: 'Order' }));
    expect(shownNames()).toEqual(['Family', 'Health', 'Career', 'Old area']);
  });

  it('shows the areas first, with placeholders until the numbers arrive', async () => {
    let answer: (value: Dream[]) => void = () => undefined;
    vi.mocked(dreamApi.listDreams).mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    renderPage(<VisionAreasPage />);
    expect(await screen.findByText('Family', { selector: '.area-dot-label' })).toBeInTheDocument();
    expect(within(row('Family')).getAllByText('Loading')).toHaveLength(3);
    expect(within(row('Family')).queryByText('0')).not.toBeInTheDocument();
    await act(async () => answer(dreams));
    expect(within(row('Family')).getByText('0')).toBeInTheDocument();
  });

  it('shows "—" and Retry when the numbers cannot load; the areas stay usable (AC-95-09)', async () => {
    vi.mocked(goalApi.listGoals).mockRejectedValueOnce(new Error('Goals are down.'));
    renderPage(<VisionAreasPage />, { route: '/vision-areas?empty=true' });
    expect(await screen.findByText('Dream and goal numbers could not be loaded.')).toBeInTheDocument();
    // FR-95-22: unknown is not "without dreams".
    expect(screen.getByText('No vision areas match these filters.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(within(row('Career')).getAllByText('—')).toHaveLength(4);
    await openRowMenu(row('Career'));
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await loadedNumbers();
    expect(screen.queryByText('Dream and goal numbers could not be loaded.')).not.toBeInTheDocument();
  });

  it('loads the numbers again after an archive and a restore (G-95-3, AC-95-08)', async () => {
    vi.mocked(visionAreaApi.archiveVisionArea).mockImplementation(async () => {
      server = { areas: [{ ...career, archived: true, status: 'ARCHIVED' }, health, family], dreams: [dreams[3]], goals: [goals[2]] };
    });
    const before = server;
    vi.mocked(archiveApi.restoreRecords).mockImplementation(async () => {
      server = before;
      return aRestore();
    });
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    await openRowMenu(row('Career'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(shownNames()).toEqual(['Health', 'Family']));
    expect(screen.queryByRole('button', { name: /^With overdue dreams/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await screen.findByText('Career', { selector: '.area-dot-label' });
    expect(within(row('Career')).queryByText('0')).not.toBeInTheDocument();
    await openRowMenu(row('Career'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    // V102 (FR-102-02): its dreams come back with it.
    expect(await within(row('Career')).findByText('3')).toBeInTheDocument();
  });

  it.each([
    ['permanentlyDeleteVisionArea', 'Delete permanently'],
    ['restoreRecords', 'Restore'],
  ])('loads the numbers again after the bulk action %s', async (request, button) => {
    server.areas = [career, oldArea];
    localStorage.setItem('vms-show-archived-vision areas', 'true');
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    const before = vi.mocked(goalApi.listGoals).mock.calls.length;
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Old area' }));
    await userEvent.click(screen.getByRole('button', { name: new RegExp(button) }));
    if (request === 'restoreRecords') {
      await waitFor(() => expect(archiveApi.restoreRecords).toHaveBeenCalledWith('token', { items: [{ kind: 'VISION_AREA', id: 9 }] }));
    } else {
      await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: button }));
      await waitFor(() => expect(visionAreaApi.permanentlyDeleteVisionArea).toHaveBeenCalledWith('token', 9));
    }
    await waitFor(() => expect(goalApi.listGoals).toHaveBeenCalledTimes(before + 1));
    expect(dreamApi.listDreams).toHaveBeenCalledTimes(before + 1);
  });

  it('uses the newest answer when two loads overlap', async () => {
    const answers: ((value: Dream[]) => void)[] = [];
    vi.mocked(dreamApi.listDreams).mockImplementation(() => new Promise((resolve) => { answers.push(resolve); }));
    renderPage(<VisionAreasPage />);
    await screen.findByText('Career', { selector: '.area-dot-label' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await waitFor(() => expect(answers).toHaveLength(2));
    await act(async () => answers[1](dreams));
    await act(async () => answers[0]([]));
    expect(screen.getByText('5 days overdue')).toBeInTheDocument();
  });
});

describe('Vision Areas chips and filters (V95 WP3)', () => {
  it('counts and filters with the chips, and a second press takes the filter off', async () => {
    renderPage(<VisionAreasPage />, { route: '/vision-areas' });
    await loadedNumbers();
    expect(total()).toHaveTextContent('Vision areas 3');
    expect(screen.getByRole('button', { name: 'Active 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Completed 1' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'With overdue dreams 1' }));
    expect(shownNames()).toEqual(['Career']);
    expect(currentLocation()).toBe('/vision-areas?overdue=true');
    expect(screen.getByRole('checkbox', { name: 'With overdue dreams' })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'With overdue dreams 1' }));
    expect(shownNames()).toHaveLength(3);

    await userEvent.click(screen.getByRole('button', { name: 'Without dreams 1' }));
    expect(shownNames()).toEqual(['Family']);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Without dreams' }));
    expect(shownNames()).toHaveLength(3);

    await userEvent.click(screen.getByRole('checkbox', { name: 'With overdue dreams' }));
    expect(shownNames()).toEqual(['Career']);
    await userEvent.click(screen.getByRole('checkbox', { name: 'With overdue dreams' }));

    await userEvent.click(screen.getByRole('button', { name: 'Completed 1' }));
    expect(shownNames()).toEqual(['Health']);
    await userEvent.click(screen.getByRole('button', { name: 'Active 2' }));
    expect(shownNames()).toEqual(['Career', 'Family']);
    await userEvent.click(screen.getByRole('button', { name: 'Active 2' }));
    expect(currentLocation()).toBe('/vision-areas');
  });

  it('hides chips that count nothing, and never counts archived areas', async () => {
    server = { areas: [career, oldArea], dreams: [dreams[1]], goals: [] };
    localStorage.setItem('vms-show-archived-vision areas', 'true');
    renderPage(<VisionAreasPage />);
    await waitFor(() => expect(total()).toHaveTextContent('Vision area 1'));
    expect(shownNames()).toEqual(['Career', 'Old area']);
    expect(screen.queryByText(/with overdue dreams$/)).not.toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/without dreams/)).not.toBeInTheDocument());
  });

  it('reads the filters from the address, and clears them all with one button (AC-95-07)', async () => {
    renderPage(<VisionAreasPage />, { route: '/vision-areas?priority=HIGH&status=ACTIVE' });
    await loadedNumbers();
    expect(shownNames()).toEqual(['Career']);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search vision areas' }), 'zzz');
    expect(screen.getByText('No vision areas match these filters.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(shownNames()).toHaveLength(3);
    expect(currentLocation()).toBe('/vision-areas');
  });

  it('waits for the numbers before saying that nothing matches', async () => {
    let answer: (value: Dream[]) => void = () => undefined;
    vi.mocked(dreamApi.listDreams).mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    renderPage(<VisionAreasPage />, { route: '/vision-areas?overdue=true' });
    await waitFor(() => expect(total()).toHaveTextContent('Vision areas 3'));
    expect(screen.queryByText('No vision areas match these filters.')).not.toBeInTheDocument();
    await act(async () => answer(dreams));
    expect(shownNames()).toEqual(['Career']);
  });

  it('searches the vision statement too', async () => {
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search vision areas' }), 'helps people');
    expect(shownNames()).toEqual(['Career']);
  });
});

describe('Vision Areas on a phone (V95 WP4)', () => {
  const card = (name: string) => screen.getByRole('link', { name }).closest('article') as HTMLElement;

  it('shows short cards with status, progress, dreams, date and only high priorities', async () => {
    stubScreen(360);
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    expect(within(card('Career')).getByText('46%')).toBeInTheDocument();
    expect(card('Career')).toHaveTextContent(/3 dreams · Target 5 days overdue/);
    expect(within(card('Career')).getByText(/high/i)).toBeInTheDocument();
    expect(card('Health')).toHaveTextContent('1 dream · Target in 12 days');
    expect(within(card('Health')).queryByText(/medium/i)).not.toBeInTheDocument();
    expect(card('Family')).toHaveTextContent('0 dreams');
    expect(within(card('Family')).queryByRole('progressbar')).not.toBeInTheDocument();
    // V142 (FR-142-01): a tap on the name opens the window.
    await userEvent.click(screen.getByRole('link', { name: 'Health' }));
    expect(await within(await screen.findByRole('dialog', { name: 'Vision Area' })).findByRole('button', { name: 'Edit Name: Health' })).toBeVisible();
  });

  it('moves a card down and back with Undo (AC-95-12)', async () => {
    vi.mocked(visionAreaApi.reorderVisionAreas).mockImplementation(async (_token, orderedIds) => {
      server = { ...server, areas: server.areas.map((area) => ({ ...area, sortOrder: orderedIds.indexOf(area.id) })) };
    });
    stubScreen(360);
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    await openRowMenu(card('Career'));
    expect(screen.queryByRole('menuitem', { name: 'Move up' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Move down' }));
    await waitFor(() => expect(visionAreaApi.reorderVisionAreas).toHaveBeenLastCalledWith('token', [2, 1, 3]));
    await waitFor(() => expect(visionAreaApi.listVisionAreas).toHaveBeenCalledTimes(2));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(visionAreaApi.reorderVisionAreas).toHaveBeenLastCalledWith('token', [1, 2, 3]));
  });

  it('shows "—" for unknown numbers, and an archived area without a way to open it', async () => {
    server.areas = [career, oldArea];
    localStorage.setItem('vms-show-archived-vision areas', 'true');
    vi.mocked(dreamApi.listDreams).mockRejectedValue(new Error('down'));
    stubScreen(360);
    renderPage(<VisionAreasPage />);
    await screen.findByText('Dream and goal numbers could not be loaded.');
    expect(card('Career')).toHaveTextContent('Dreams —');
    expect(screen.queryByRole('button', { name: 'Old area' })).not.toBeInTheDocument();
    expect(screen.getByText('Old area').closest('article')).toHaveTextContent('Dreams —');
  });
});

describe('Vision Areas board and the Archived status (V95 WP4, WP5)', () => {
  const boardCard = (name: string) => screen.getByText(name, { selector: 'strong *' }).closest('article') as HTMLElement;
  const headings = () => screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent?.replace(/\d+$/, ''));

  beforeEach(() => localStorage.setItem('vms-view-vision-areas', JSON.stringify('board')));

  it('shows the numbers on each card and marks a card with overdue dreams (FR-95-27)', async () => {
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    // V145: the code is at the top of the card; dreams and the next target have their own lines.
    expect(boardCard('Career')).toHaveTextContent(/VA-001.*3 dreams.*Target 5 days overdue/);
    expect(boardCard('Career')).toHaveClass('list-card--overdue');
    expect(within(boardCard('Career')).getByText('46%')).toBeInTheDocument();
    expect(boardCard('Health')).toHaveTextContent(/VA-002.*1 dream.*Target in 12 days/);
    expect(boardCard('Health')).not.toHaveClass('list-card--overdue');
    expect(boardCard('Family')).toHaveTextContent(/VA-003.*0 dreams/);
  });

  it('shows "—" on a card while its dreams are not known', async () => {
    vi.mocked(dreamApi.listDreams).mockRejectedValue(new Error('down'));
    renderPage(<VisionAreasPage />);
    await screen.findByText('Dream and goal numbers could not be loaded.');
    expect(boardCard('Career')).toHaveTextContent(/VA-001.*Dreams —/);
  });

  it('has an Archived column only with "Show archived", closed to moves (AC-95-10)', async () => {
    server.areas = [career, halfArchived, oldArea];
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    expect(headings()).toEqual(['Active', 'Paused', 'Completed']);
    expect(screen.getByText(/^1 area has the status Archived but is not fully archived/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await screen.findByText('Old area', { selector: 'strong *' });
    expect(headings()).toEqual(['Active', 'Paused', 'Completed', 'Archived']);
    expect(screen.queryByText(/not fully archived/)).not.toBeInTheDocument();
    await userEvent.click(within(boardCard('Career')).getByRole('combobox', { name: 'Move to status' }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Active', 'Paused', 'Completed']);
    await userEvent.keyboard('{Escape}');
    // Out of the column only by Edit, Archive or Restore in the menu.
    expect(within(boardCard('Study')).queryByRole('combobox')).not.toBeInTheDocument();

    const archivedColumn = document.querySelector('[data-column="ARCHIVED"]') as HTMLElement;
    const dataTransfer = { setData: vi.fn(), getData: () => '1', effectAllowed: '', dropEffect: '' };
    fireEvent.dragStart(boardCard('Career'), { dataTransfer });
    fireEvent.dragOver(archivedColumn, { dataTransfer });
    expect(archivedColumn).not.toHaveClass('kanban-column--over');
    fireEvent.drop(archivedColumn, { dataTransfer });
    expect(visionAreaApi.updateVisionAreaStatus).not.toHaveBeenCalled();

    fireEvent.dragStart(boardCard('Career'), { dataTransfer });
    fireEvent.drop(document.querySelector('[data-column="PAUSED"]') as HTMLElement, { dataTransfer });
    expect(visionAreaApi.updateVisionAreaStatus).toHaveBeenCalledWith('token', 1, 'PAUSED');
  });

  it('counts several half-archived areas that the board leaves out', async () => {
    server.areas = [career, halfArchived, { ...halfArchived, id: 5, name: 'Music' }];
    renderPage(<VisionAreasPage />);
    expect(await screen.findByText(/^2 areas have the status Archived/)).toBeInTheDocument();
  });

  it('does not offer "Archived" in the form (FR-95-28)', async () => {
    localStorage.clear();
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    await openRowMenu(row('Career'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Edit Vision Area' }));
    expect(dialog.queryByText(/not fully archived/)).not.toBeInTheDocument();
    await userEvent.click(dialog.getByRole('combobox', { name: 'Status' }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Active', 'Paused', 'Completed']);
  });

  it('explains a half-archived area and lets the person choose another status (AC-95-11)', async () => {
    localStorage.clear();
    server.areas = [career, halfArchived];
    renderPage(<VisionAreasPage />);
    await loadedNumbers();
    await openRowMenu(row('Study'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('This area is not fully archived. Choose another status, or use Archive in the row menu.')).toBeInTheDocument();
    const status = dialog.getByRole('combobox', { name: 'Status' });
    expect(status).toHaveTextContent('Archived');
    await userEvent.click(status);
    expect(screen.getByRole('option', { name: 'Archived' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByRole('option', { name: 'Active' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Save changes' }));
    expect(visionAreaApi.updateVisionArea).toHaveBeenCalledWith('token', 4, expect.objectContaining({ name: 'Study', status: 'ACTIVE' }));
  });
});
