import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { mockArchiveApi } from '../test/archive';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import { DreamsPage } from './DreamsPage';

vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/visionAreaApi');

const home = aDream({ id: 1, code: 'D-001', visionAreaId: 1, title: 'Own a home', dreamType: 'LONG_TERM', status: 'ACTIVE', current: true, letterRank: 'A' });
const study = aDream({ id: 2, code: 'D-002', visionAreaId: 1, title: 'Finish my studies', status: 'IDEA', moonshot: true, priority: 'HIGH' });

async function show(view?: 'board', dreams = [home, study]) {
  vi.mocked(dreamApi.listDreams).mockResolvedValue(dreams);
  if (view) localStorage.setItem('vms-view-dreams', JSON.stringify(view));
  renderPage(<DreamsPage />);
  await screen.findByText(dreams[0].title);
}

describe('Dreams board and list (BRD V145)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, visionAreaApi]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 1, dreamId: 1, progressPercent: 30 }), aGoal({ id: 2, dreamId: 1, progressPercent: 70 })]);
  });

  it('draws the card with its context, progress from its goals and the Current dream mark (FR-145-10)', async () => {
    await show('board', [home]);
    const card = screen.getByRole('article');
    expect(within(card).getByText(/^Career · .* · Rank A · 2 goals$/)).toBeInTheDocument();
    expect(await within(card).findByText('50%')).toBeInTheDocument();
    expect(within(card).getByText('Current dream')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'View dream' })).toBeInTheDocument();
  });

  it('gives the form the status of the column, where the decision check still applies (AC-145-04)', async () => {
    localStorage.setItem('vms-board-folded-dreams', '[]');
    await show('board');
    for (const column of ['Completed', 'Archived']) {
      expect(screen.queryByRole('button', { name: `Create dream in ${column}` })).not.toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole('button', { name: 'Create dream in Idea' }));
    const dialog = await screen.findByRole('dialog');
    const more = within(dialog).queryByRole('button', { name: /^More details/ });
    if (more && more.getAttribute('aria-expanded') !== 'true') await userEvent.click(more);
    expect(within(dialog).getByRole('combobox', { name: 'Status' })).toHaveTextContent('Idea');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(dreamApi.createDream).not.toHaveBeenCalled();
  });

  it('shows the area once above the table, with View on each row (FR-145-19, FR-145-20)', async () => {
    await show();
    expect(within(document.querySelector('.table-shared') as HTMLElement).getByRole('link', { name: 'Career' })).toBeInTheDocument();
    const row = screen.getByRole('link', { name: 'Finish my studies' }).closest('tr') as HTMLElement;
    expect(within(row).queryByRole('link', { name: 'Career' })).not.toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'View dream' })).toBeInTheDocument();
  });
});
