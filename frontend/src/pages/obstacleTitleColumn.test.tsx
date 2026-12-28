import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as followUpApi from '../api/followUpApi';
import * as followUpsDueApi from '../api/followUpsDueApi';
import * as goalApi from '../api/goalApi';
import * as helperApi from '../api/helperApi';
import * as obstacleApi from '../api/obstacleApi';
import * as partnerApi from '../api/partnerApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import { answerEmptyLists, pageOf } from '../test/apiMocks';
import { anObstacle } from '../test/builders';
import { renderPage } from '../test/render';
import { ObstaclesPage } from './ObstaclesPage';

vi.mock('../api/dreamApi');
vi.mock('../api/followUpApi');
vi.mock('../api/followUpsDueApi');
vi.mock('../api/goalApi');
vi.mock('../api/helperApi');
vi.mock('../api/obstacleApi');
vi.mock('../api/partnerApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/planNamesApi', () => ({
  listTaskLinks: async () => [],
}));

const LONG = 'The ethics committee asks for one more signed letter from every provincial health office before we may start';

/** V97 (FR-97-01, -02, -08, -09, -14): the wide title and the two-line Action column of the Obstacles table. */
describe('the Obstacles table', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, obstacleApi, partnerApi, stepApi, taskApi]);
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([]));
    vi.mocked(followUpApi.listFollowUps).mockResolvedValue([]);
    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
    vi.mocked(obstacleApi.listObstacles).mockResolvedValue([
      anObstacle({ id: 1, title: LONG, nextStep: 'FIND_HELP' }),
      anObstacle({ id: 2, title: 'Solved already', status: 'RESOLVED', nextStep: null }),
    ]);
  });

  const cellsOf = async (title: string) => {
    const cell = (await screen.findByRole('button', { name: title })).closest('td') as HTMLElement;
    const row = cell.parentElement as HTMLElement;
    return { cell, row, actions: row.querySelector('td.row-actions') as HTMLElement };
  };

  it('marks the title column once, with the whole title in it', async () => {
    renderPage(<ObstaclesPage />);
    const { cell, row } = await cellsOf(LONG);
    expect(cell).toHaveClass('title-col');
    expect(cell).toHaveTextContent(LONG);
    expect(row.querySelectorAll('.title-col')).toHaveLength(1);
    expect(cell.closest('.wide-title-table')).toHaveClass('wide-title-table--shared');
  });

  it('puts the next step first, and the help icon and the menu together after it', async () => {
    renderPage(<ObstaclesPage />);
    const { actions } = await cellsOf(LONG);
    const [step, icons, ...rest] = [...actions.children];
    expect(rest).toHaveLength(0);
    expect(step).toHaveAccessibleName(`Find help for ${LONG}`);
    expect(icons).toHaveClass('row-action-icons');
    expect(within(icons as HTMLElement).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      `Help with this: ${LONG}`, 'Obstacle actions',
    ]);
  });

  it('leaves no empty line above the icons of a resolved obstacle', async () => {
    renderPage(<ObstaclesPage />);
    const { actions } = await cellsOf('Solved already');
    expect([...actions.children].map((child) => child.className)).toEqual(['row-action-icons']);
  });

  it('keeps the Board view without the wrapper and the wide title', async () => {
    renderPage(<ObstaclesPage />);
    await cellsOf(LONG);
    await userEvent.click(screen.getByRole('button', { name: 'Board' }));
    await waitFor(() => expect(document.querySelector('.data-table')).toBeNull());
    expect(await screen.findByRole('button', { name: `Find help for ${LONG}` })).toBeInTheDocument();
    expect(document.querySelector('.row-action-icons, .wide-title-table')).toBeNull();
  });
});
