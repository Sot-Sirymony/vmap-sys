import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as aiPlanApi from '../api/aiPlanApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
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
vi.mock('../api/visionAreaApi');

const career = aVisionArea({ id: 1, name: 'Career', sortOrder: 0 });
const oldArea = aVisionArea({ id: 9, name: 'Old area', archived: true, status: 'ARCHIVED', sortOrder: null });
const book = aDream({ id: 2, visionAreaId: 1, title: 'Write a book', sortOrder: 0 });
const oldDream = aDream({ id: 8, visionAreaId: 1, title: 'Old dream', archived: true, status: 'ARCHIVED', sortOrder: 1 });

const pages = [
  { name: 'Dreams', page: <DreamsPage />, route: '/dreams?priority=HIGH', title: 'Write a book', field: 'Title', dialog: 'Edit Dream',
    address: '/dreams/2', way: 'Open the map', old: 'Old dream', archivedKey: 'dreams' },
  { name: 'Vision Areas', page: <VisionAreasPage />, route: '/vision-areas?priority=HIGH', title: 'Career', field: 'Name', dialog: 'Edit Vision Area',
    address: '/dreams?visionAreaId=1', way: 'View dreams', old: 'Old area', archivedKey: 'vision areas' },
];

describe.each(pages)('the title on $name (V141)', ({ page, route, title, field, dialog, address, way, old, archivedKey }) => {
  // The area's name also stands under a dream's title, so a link is found by its whole name.
  const link = () => screen.findByRole('link', { name: title });
  const inWindow = async () => within(await screen.findByRole('dialog', { name: dialog }));

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    mockArchiveApi();
    answerEmptyLists([aiPlanApi, dreamApi, goalApi, visionAreaApi]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 });
    vi.mocked(dreamApi.listDreams).mockResolvedValue([{ ...book, priority: 'HIGH' }, { ...oldDream, priority: 'HIGH' }]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([{ ...career, priority: 'HIGH' }, { ...oldArea, priority: 'HIGH' }]);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('opens the edit window, stays on the page and gives the focus back', async () => {
    renderPage(page, { route });
    const pressed = await link();
    expect(pressed).toHaveAttribute('aria-haspopup', 'dialog');
    pressed.focus();
    await userEvent.keyboard('{Enter}');
    expect((await inWindow()).getByRole('textbox', { name: field })).toHaveValue(title);
    expect(currentLocation()).toBe(route);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await link()).toHaveFocus();
  });

  it('opens it on a phone too', async () => {
    stubScreen(360);
    renderPage(page, { route });
    await userEvent.click(await link());
    expect((await inWindow()).getByRole('textbox', { name: field })).toHaveValue(title);
  });

  it('opens it on the board, where the title does not take the drag from its card', async () => {
    renderPage(page, { route });
    await link();
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    const onBoard = await link();
    expect(onBoard).toHaveAttribute('draggable', 'false');
    expect(onBoard.closest('article')).toHaveAttribute('draggable', 'true');
    await userEvent.click(onBoard);
    expect((await inWindow()).getByRole('textbox', { name: field })).toHaveValue(title);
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

  it('has the way to the map or the dreams in the window, and offers unsaved text the next time', async () => {
    const { unmount } = renderPage(page, { route });
    await userEvent.click(await link());
    const shown = await inWindow();
    await userEvent.type(shown.getByRole('textbox', { name: field }), ' now');
    await userEvent.click(shown.getByRole('link', { name: way }));
    expect(currentLocation()).toBe(address);
    unmount();
    renderPage(page, { route });
    await userEvent.click(await link());
    await userEvent.click((await inWindow()).getByRole('button', { name: /^Restore/ }));
    expect((await inWindow()).getByRole('textbox', { name: field })).toHaveValue(`${title} now`);
  });

  it('shows an archived title as plain text, in the list and on the board', async () => {
    localStorage.setItem(`vms-show-archived-${archivedKey}`, 'true');
    renderPage(page, { route });
    await link();
    expect(screen.getByText(old).closest('a')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    expect(screen.getByText(old).closest('a')).toBeNull();
  });
});
