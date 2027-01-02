import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as aiPlanApi from '../api/aiPlanApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { answerEmptyLists } from '../test/apiMocks';
import { mockArchiveApi } from '../test/archive';
import { aDream, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import { stubScreen } from '../test/screenSize';
import { DreamsPage } from './DreamsPage';
import { VisionAreasPage } from './VisionAreasPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiPlanApi');
vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const career = aVisionArea({ id: 1, name: 'Career', sortOrder: 0 });
const oldArea = aVisionArea({ id: 9, name: 'Old area', archived: true, status: 'ARCHIVED', sortOrder: null });
const book = aDream({ id: 2, visionAreaId: 1, title: 'Write a book', sortOrder: 0 });
const oldDream = aDream({ id: 8, visionAreaId: 1, title: 'Old dream', archived: true, status: 'ARCHIVED', sortOrder: 1 });

const pages = [
  { name: 'Dreams', page: <DreamsPage />, route: '/dreams?priority=HIGH', title: 'Write a book', id: 2, kind: 'dream', field: 'Title', dialog: 'Dream',
    address: '/dreams/2', way: 'Open the map', old: 'Old dream', archivedKey: 'dreams' },
  { name: 'Vision Areas', page: <VisionAreasPage />, route: '/vision-areas?priority=HIGH', title: 'Career', id: 1, kind: 'area', field: 'Name', dialog: 'Vision Area',
    address: '/dreams?visionAreaId=1', way: 'View dreams', old: 'Old area', archivedKey: 'vision areas' },
];

/** V141, and V142: the window is that of a record, as on Goals. */
describe.each(pages)('the title on $name (V141, V142)', ({ page, route, title, id, kind, field, dialog, address, way, old, archivedKey }) => {
  // The area's name also stands under a dream's title, so a link is found by its whole name.
  const link = () => screen.findByRole('link', { name: title });
  const inWindow = async () => within(await screen.findByRole('dialog', { name: dialog }));
  const heading = async (name = title) => (await inWindow()).findByRole('button', { name: `Edit ${field}: ${name}` });

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    mockArchiveApi();
    answerEmptyLists([aiPlanApi, dreamApi, goalApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 });
    vi.mocked(dreamApi.listDreams).mockResolvedValue([{ ...book, priority: 'HIGH' }, { ...oldDream, priority: 'HIGH' }]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([{ ...career, priority: 'HIGH' }, { ...oldArea, priority: 'HIGH' }]);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('opens the window of the record, stays on the page and gives the focus back', async () => {
    renderPage(page, { route });
    const pressed = await link();
    expect(pressed).toHaveAttribute('aria-haspopup', 'dialog');
    pressed.focus();
    await userEvent.keyboard('{Enter}');
    expect(await heading()).toBeVisible();
    expect(currentLocation()).toBe(`${route}&open=${id}&openKind=${kind}`);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await link()).toHaveFocus();
  });

  it('opens it on a phone too', async () => {
    stubScreen(360);
    renderPage(page, { route });
    await userEvent.click(await link());
    expect(await heading()).toBeVisible();
  });

  it('opens it on the board, where the title does not take the drag from its card', async () => {
    renderPage(page, { route });
    await link();
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const onBoard = await link();
    expect(onBoard).toHaveAttribute('draggable', 'false');
    expect(onBoard.closest('article')).toHaveAttribute('draggable', 'true');
    await userEvent.click(onBoard);
    expect(await heading()).toBeVisible();
  });

  it('leaves Ctrl, Cmd and Shift with a click to the browser', async () => {
    renderPage(page, { route });
    const pressed = await link();
    expect(pressed).toHaveAttribute('href', address);
    for (const key of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
      const click = createEvent.click(pressed, { button: 0, ...key });
      fireEvent(pressed, click);
      expect(click.defaultPrevented).toBe(false);
    }
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('has the way to the map or the dreams in the window, and keeps unsaved text for the next time', async () => {
    const { unmount } = renderPage(page, { route });
    await userEvent.click(await link());
    await userEvent.click(await heading());
    const shown = await inWindow();
    await userEvent.type(shown.getByRole('textbox', { name: field }), ' now');
    expect(shown.getByText('Unsaved changes')).toBeVisible();
    await userEvent.click(shown.getByRole('link', { name: way }));
    expect(currentLocation()).toBe(address);
    unmount();
    renderPage(page, { route });
    await userEvent.click(await link());
    expect(await heading(`${title} now`)).toBeVisible();
  });

  it('opens an archived record to read, with Restore', async () => {
    localStorage.setItem(`vms-show-archived-${archivedKey}`, 'true');
    renderPage(page, { route });
    await userEvent.click(await screen.findByRole('link', { name: old }));
    const shown = await inWindow();
    expect(await shown.findByRole('heading', { level: 1, name: old })).toBeVisible();
    expect(shown.getByRole('button', { name: 'Restore' })).toBeVisible();
    expect(shown.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });
});
