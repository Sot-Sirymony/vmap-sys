import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiClient from '../../api/apiClient';
import * as archiveApi from '../../api/archiveApi';
import * as cohortApi from '../../api/cohortApi';
import * as dreamApi from '../../api/dreamApi';
import * as goalApi from '../../api/goalApi';
import * as growthApi from '../../api/growthApi';
import * as obstacleApi from '../../api/obstacleApi';
import * as recordChangeApi from '../../api/recordChangeApi';
import * as stepApi from '../../api/stepApi';
import * as taskApi from '../../api/taskApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { answerEmptyLists } from '../../test/apiMocks';
import { mockArchiveApi } from '../../test/archive';
import { aDream, aGoal, aVisionArea } from '../../test/builders';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { currentLocation, renderPage } from '../../test/render';
import type { Dream, VisionArea } from '../../types/vision';
import * as download from '../../utils/saveBlob';
import type { DrawerKind } from '../in-place/target';
import { useRecordDrawer } from './useRecordDrawer';

vi.mock('../../api/archiveApi');
vi.mock('../../api/cohortApi');
vi.mock('../../api/dreamApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/growthApi');
vi.mock('../../api/obstacleApi');
vi.mock('../../api/recordChangeApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/taskApi');
vi.mock('../../api/visionAreaApi');
vi.mock('../../utils/saveBlob');
vi.mock('../../api/apiClient', async (original) => ({
  ...(await original<typeof import('../../api/apiClient')>()),
  fetchAllPages: vi.fn(),
}));

const onChanged = vi.fn();

function Host({ kind }: Readonly<{ kind: DrawerKind }>) {
  return useRecordDrawer(kind, onChanged).drawer;
}

/** BRD 142: a dream and a vision area have the window of a goal. */
describe('the windows of a dream and a vision area (V142)', () => {
  let dreams: Dream[];
  let areas: VisionArea[];

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    mockArchiveApi();
    dreams = [
      aDream({ id: 2, code: 'D-002', visionAreaId: 1, title: 'Own a home', status: 'ACTIVE', priority: 'HIGH', whyImportant: 'My family', imageUrl: 'https://example.com/home.jpg', sortOrder: 0 }),
      aDream({ id: 3, code: 'D-003', visionAreaId: 1, title: 'Write a book', status: 'IDEA', sortOrder: 1 }),
    ];
    areas = [aVisionArea({ id: 1, code: 'VA-001', name: 'Career', sortOrder: 0 }), aVisionArea({ id: 4, code: 'VA-004', name: 'Health', sortOrder: 1 })];
    answerEmptyLists([cohortApi, dreamApi, goalApi, obstacleApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(dreamApi.listDreams).mockImplementation(async () => dreams);
    vi.mocked(visionAreaApi.listVisionAreas).mockImplementation(async () => areas);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 5, code: 'G-005', dreamId: 2, title: 'Save a deposit', progressPercent: 40, targetDate: '2027-05-01' })]);
    vi.mocked(dreamApi.updateDream).mockImplementation(async (_token, id, request) => {
      dreams = dreams.map((dream) => (dream.id === id ? { ...dream, ...request } as Dream : dream));
      return dreams[0];
    });
    vi.mocked(visionAreaApi.updateVisionArea).mockImplementation(async (_token, id, request) => {
      areas = areas.map((area) => (area.id === id ? { ...area, ...request } : area));
      return areas[0];
    });
    vi.mocked(visionAreaApi.updateVisionAreaStatus).mockImplementation(async (_token, id, next) => {
      areas = areas.map((area) => (area.id === id ? { ...area, status: next } : area));
      return areas[0];
    });
    vi.mocked(dreamApi.dreamHasLinkedPartner).mockResolvedValue(true);
    vi.mocked(dreamApi.getDreamArchiveImpact).mockResolvedValue({ dreams: 0, goals: 1, steps: 0, tasks: 0 } as never);
    vi.mocked(visionAreaApi.getVisionAreaArchiveImpact).mockResolvedValue({ dreams: 2, goals: 1, steps: 0, tasks: 0 } as never);
    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([{ id: 8, title: 'No savings', relatedDreamId: 2, severity: 'HIGH', archived: false } as never]);
    vi.mocked(apiClient.fetchAllPages).mockImplementation(async (path: string) => (path.startsWith('/partners')
      ? [{ id: 9, name: 'Dara', relatedDreamId: 2, status: 'ACTIVE', archived: false }]
      : [{ id: 10, subject: '', relatedDreamId: 2, status: 'DRAFT', archived: false }]) as never);
    vi.mocked(recordChangeApi.applyRecordChanges).mockImplementation(async (_token, [change]) => {
      dreams = dreams.map((dream) => (dream.id === change.id ? { ...dream, status: change.to } as Dream : dream));
      return [{ saved: true, undo: 'entry' } as never];
    });
    vi.mocked(recordChangeApi.undoRecordChanges).mockResolvedValue([]);
  });

  async function open(kind: 'dream' | 'area', id: number) {
    const user = userEvent.setup();
    renderPage(<Host kind={kind} />, { route: `/${kind === 'dream' ? 'dreams' : 'vision-areas'}?open=${id}` });
    await screen.findByRole('heading', { level: 1 });
    return user;
  }
  const save = () => screen.getByRole('button', { name: 'Save changes' });
  async function menu(user: ReturnType<typeof userEvent.setup>, name: string) {
    await user.click(screen.getByRole('button', { name: 'More actions' }));
    await user.click(screen.getByRole('menuitem', { name }));
  }
  async function status(user: ReturnType<typeof userEvent.setup>, name: string) {
    await user.click(screen.getByRole('button', { name: /^Status: / }));
    await user.click(screen.getByRole('menuitem', { name }));
  }

  it('shows a dream with its area, place, goals, obstacles, partners and messages', async () => {
    const user = await open('dream', 2);
    expect(screen.getByRole('dialog', { name: 'Dream' })).toBeVisible();
    const path = within(screen.getByRole('navigation', { name: 'Breadcrumb' }));
    expect(path.getByRole('link', { name: 'Career' })).toHaveAttribute('href', '/vision-areas?open=1');
    expect(screen.getByText('Dream 1 of 2')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Save a deposit' })).toHaveAttribute('href', '/goals/5');
    // Worked out from its goal, as the server keeps no average for a dream.
    expect(screen.getByRole('button', { name: /^40%/ })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Goal' })).toHaveAttribute('href', '/goals?create=goal&parent=2');
    await user.click(screen.getByRole('button', { name: /^Obstacles/ }));
    expect(screen.getByRole('link', { name: 'No savings' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /^Partners and messages/ }));
    expect(screen.getByRole('link', { name: 'Dara' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Next: Write a book' }));
    expect(await screen.findByRole('button', { name: 'Edit Title: Write a book' })).toBeVisible();
    expect(currentLocation()).toContain('open=3');
    await user.click(screen.getByRole('button', { name: 'Back to D-002' }));
    expect(await screen.findByRole('button', { name: 'Edit Title: Own a home' })).toBeVisible();
  });

  it('sends the fields of a dream together with Save changes, and Undo puts them back', async () => {
    const user = await open('dream', 2);
    expect(save()).toBeDisabled();
    await user.clear(screen.getByRole('textbox', { name: 'Success Definition' }));
    await user.type(screen.getByRole('textbox', { name: 'Success Definition' }), 'Keys in hand ');
    fireEvent.change(screen.getByLabelText('Target date'), { target: { value: '2028-01-10' } });
    await user.click(screen.getByRole('combobox', { name: 'Vision Area' }));
    await user.click(screen.getByRole('option', { name: 'Health' }));
    await user.click(screen.getByRole('combobox', { name: 'Type' }));
    await user.click(screen.getByRole('option', { name: 'Short Term' }));
    await user.type(screen.getByRole('textbox', { name: 'Rank' }), 'b');
    fireEvent.change(screen.getByRole('textbox', { name: 'Visual anchor (image link)' }), { target: { value: 'https://example.com/b.jpg' } });
    expect(dreamApi.updateDream).not.toHaveBeenCalled();
    await user.click(save());
    expect(await screen.findByText('Changes saved.')).toBeVisible();
    expect(dreamApi.updateDream).toHaveBeenCalledTimes(1);
    expect(dreamApi.updateDream).toHaveBeenCalledWith(expect.anything(), 2, expect.objectContaining({
      title: 'Own a home', whyImportant: 'My family', successDefinition: 'Keys in hand', targetDate: '2028-01-10', visionAreaId: 4,
      dreamType: 'SHORT_TERM', letterRank: 'B', imageUrl: 'https://example.com/b.jpg',
    }));
    expect(onChanged).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(dreamApi.updateDream).toHaveBeenLastCalledWith(expect.anything(), 2, expect.objectContaining({ visionAreaId: 1, imageUrl: 'https://example.com/home.jpg' })));
  });

  it('sets the progress of a dream without goals by hand', async () => {
    const user = await open('dream', 3);
    fireEvent.change(screen.getByRole('slider', { name: 'Progress %' }), { target: { value: '30' } });
    await user.click(save());
    await waitFor(() => expect(dreamApi.setDreamProgress).toHaveBeenCalledWith(expect.anything(), 3, 30));
    expect(dreamApi.updateDream).not.toHaveBeenCalled();
  });

  it('saves a status at once, with Undo, and says why it was refused', async () => {
    const user = await open('dream', 2);
    await status(user, 'Completed');
    expect(await screen.findByText('Status changed to Completed.')).toBeVisible();
    expect(recordChangeApi.applyRecordChanges).toHaveBeenCalledWith(expect.anything(), [{ kind: 'DREAM', id: 2, field: 'STATUS', from: 'ACTIVE', to: 'COMPLETED' }]);
    expect(dreamApi.dreamHasLinkedPartner).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(recordChangeApi.undoRecordChanges).toHaveBeenCalledWith(expect.anything(), ['entry']);
    vi.mocked(recordChangeApi.applyRecordChanges).mockResolvedValueOnce([{ saved: false, reason: 'Write why it matters first.' } as never]);
    await status(user, 'Paused');
    expect(await screen.findByText('Write why it matters first.')).toBeVisible();
  });

  it('asks the eight questions before a high-priority moonshot dream becomes Active, and sends them with the status', async () => {
    dreams = [aDream({ id: 2, visionAreaId: 1, title: 'Fly', status: 'PAUSED', priority: 'HIGH', moonshot: true, whyImportant: 'Joy' })];
    const user = await open('dream', 2);
    await status(user, 'Active');
    expect(recordChangeApi.applyRecordChanges).not.toHaveBeenCalled();
    expect(screen.getByText('Before you move this moonshot dream to Active…')).toBeVisible();
    for (const no of screen.getAllByRole('button', { name: 'No' })) await user.click(no);
    await user.type(screen.getByRole('textbox', { name: 'Moonshot vision' }), 'To the moon');
    await user.click(save());
    await waitFor(() => expect(dreamApi.updateDream).toHaveBeenCalledWith(expect.anything(), 2, expect.objectContaining({
      status: 'ACTIVE', decisionSkippedResearch: false, decisionDismissedDisagreeingAdvice: false, moonshotVision: 'To the moon',
    })));
  });

  it('keeps a new reason together with leaving Idea', async () => {
    const user = await open('dream', 3);
    await user.clear(screen.getByRole('textbox', { name: 'Why Important' }));
    await user.type(screen.getByRole('textbox', { name: 'Why Important' }), 'It helps others');
    await status(user, 'Active');
    expect(recordChangeApi.applyRecordChanges).not.toHaveBeenCalled();
    await user.click(save());
    await waitFor(() => expect(dreamApi.updateDream).toHaveBeenCalledWith(expect.anything(), 3, expect.objectContaining({ status: 'ACTIVE', whyImportant: 'It helps others' })));
  });

  it('has the actions of a dream in its menu', async () => {
    const user = await open('dream', 2);
    vi.mocked(growthApi.markCurrentDream).mockResolvedValue(undefined as never);
    await menu(user, 'Make this my current dream');
    expect(growthApi.markCurrentDream).toHaveBeenCalledWith(expect.anything(), 2);
    await menu(user, 'Copy details');
    expect(await screen.findByText('Details copied.')).toBeVisible();
    expect(await navigator.clipboard.readText()).toContain('Why Important: My family');
    await menu(user, 'Export as JSON');
    expect(download.saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'D-002.json');
    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    await waitFor(async () => expect(await navigator.clipboard.readText()).toMatch(/\/dreams\?open=2$/));
    await menu(user, 'Move dates…');
    const mover = await screen.findByRole('dialog', { name: 'Move Own a home' });
    await user.click(within(mover).getAllByRole('button', { name: /^(Cancel|Close)$/ })[0]);
    await menu(user, 'Read-only view');
    expect(screen.getByRole('heading', { level: 1, name: 'Own a home' })).toBeVisible();
    await menu(user, 'Edit again');
    vi.mocked(dreamApi.archiveDream).mockImplementation(async () => { dreams = [{ ...dreams[0], archived: true }, dreams[1]]; });
    await menu(user, 'Archive');
    await user.click(within(await screen.findByRole('dialog', { name: 'Confirm archive' })).getByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('This dream is archived.')).toBeVisible();
    await menu(user, 'Restore');
    await waitFor(() => expect(archiveApi.restoreRecords).toHaveBeenCalled());
  });

  it('changes a vision area, and shows its dreams with their numbers', async () => {
    const user = await open('area', 1);
    expect(screen.getByRole('dialog', { name: 'Vision Area' })).toBeVisible();
    expect(screen.getByText('Vision area 1 of 2')).toBeVisible();
    expect(screen.getAllByText('40%')[0]).toBeVisible();
    await user.type(screen.getByRole('textbox', { name: 'Vision Statement' }), 'Work that helps');
    await user.click(screen.getByRole('combobox', { name: 'Priority' }));
    await user.click(screen.getByRole('option', { name: 'Critical' }));
    await user.click(save());
    await waitFor(() => expect(visionAreaApi.updateVisionArea).toHaveBeenCalledWith(expect.anything(), 1, expect.objectContaining({ name: 'Career', visionStatement: 'Work that helps', priority: 'CRITICAL' })));
    await user.click(screen.getByRole('link', { name: 'Own a home' }));
    expect(await screen.findByRole('dialog', { name: 'Dream' })).toBeVisible();
    expect(await screen.findByRole('button', { name: 'Back to VA-001' })).toBeVisible();
  });

  it('saves the status of an area at once, with Undo, and archives it after a question', async () => {
    const user = await open('area', 4);
    expect(screen.getByText('No dreams yet.')).toBeVisible();
    await status(user, 'Paused');
    expect(visionAreaApi.updateVisionAreaStatus).toHaveBeenCalledWith(expect.anything(), 4, 'PAUSED');
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(visionAreaApi.updateVisionAreaStatus).toHaveBeenLastCalledWith(expect.anything(), 4, 'ACTIVE');
    vi.mocked(visionAreaApi.updateVisionAreaStatus).mockRejectedValueOnce(new Error('The server is busy.'));
    await status(user, 'Completed');
    expect(await screen.findByText('The server is busy.')).toBeVisible();
    await menu(user, 'Archive');
    vi.mocked(visionAreaApi.archiveVisionArea).mockRejectedValueOnce(new Error('It cannot be archived now.'));
    const question = within(await screen.findByRole('dialog', { name: 'Confirm archive' }));
    await user.click(question.getByRole('button', { name: 'Archive' }));
    await expectErrorInDialog('It cannot be archived now.');
    await user.click(question.getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Confirm archive' })).not.toBeInTheDocument());
    await waitFor(() => expect(visionAreaApi.archiveVisionArea).toHaveBeenCalledWith(expect.anything(), 4));
  });

  it('says that an area has only the word Archived', async () => {
    areas = [aVisionArea({ id: 1, name: 'Career', status: 'ARCHIVED', archived: false })];
    await open('area', 1);
    expect(screen.getByText(/^This area is not fully archived/)).toBeVisible();
  });

  it('asks before changes are lost', async () => {
    const user = await open('area', 1);
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'x');
    await user.keyboard('{Escape}');
    const question = await screen.findByRole('dialog', { name: 'Discard your changes?' });
    await user.click(within(question).getByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(visionAreaApi.updateVisionArea).not.toHaveBeenCalled();
  });

  it.each([['dream', 'Dreams'], ['area', 'Vision Areas']] as const)('leads from a %s that is not there to its list, and says when nothing loads', async (kind, list) => {
    const { unmount } = renderPage(<Host kind={kind} />, { route: '/today?open=99' });
    expect(await screen.findByRole('button', { name: `Go to ${list}` })).toBeVisible();
    unmount();
    vi.mocked(dreamApi.listDreams).mockRejectedValue(new Error('No connection.'));
    renderPage(<Host kind={kind} />, { route: '/today?open=1' });
    expect(await screen.findByText('No connection.')).toBeVisible();
  });
});
