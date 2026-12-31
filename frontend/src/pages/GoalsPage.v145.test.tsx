import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as obstacleApi from '../api/obstacleApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { mockArchiveApi } from '../test/archive';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import { GoalsPage } from './GoalsPage';

vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/obstacleApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const deposit = aGoal({ id: 1, code: 'G-001', dreamId: 1, title: 'Save a deposit', progressPercent: 40 });
const offer = aGoal({ id: 2, code: 'G-002', dreamId: 1, title: 'Get an offer' });
const paper = aGoal({ id: 3, code: 'G-003', dreamId: 2, title: 'Write a paper' });

async function show(goals = [deposit, offer], view?: 'board') {
  vi.mocked(goalApi.listGoals).mockResolvedValue(goals);
  if (view) localStorage.setItem('vms-view-goals', JSON.stringify(view));
  renderPage(<GoalsPage />);
  await screen.findByText(goals[0].title);
}

const statusOfForm = async () => {
  const dialog = await screen.findByRole('dialog');
  const more = within(dialog).getByRole('button', { name: /^More details/ });
  if (more.getAttribute('aria-expanded') !== 'true') await userEvent.click(more);
  return { dialog, status: within(dialog).getByRole('combobox', { name: 'Status' }) };
};

describe('Goals board and list (BRD V145)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, obstacleApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, visionAreaId: 1, title: 'Own a home' }), aDream({ id: 2, visionAreaId: 1, title: 'Researcher' })]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
  });

  it('offers quick create on every column but Completed (D-145-5)', async () => {
    localStorage.setItem('vms-board-folded-goals', '[]');
    await show(undefined, 'board');
    for (const column of ['Not started', 'In progress', 'Waiting', 'Blocked', 'Paused']) {
      expect(screen.getByRole('button', { name: `Create goal in ${column}` })).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: 'Create goal in Completed' })).not.toBeInTheDocument();
  });

  it('opens the form with the status of the column, and forgets it when closed (FR-145-07)', async () => {
    await show(undefined, 'board');
    await userEvent.click(screen.getByRole('button', { name: 'Create goal in In progress' }));
    let form = await statusOfForm();
    expect(form.status).toHaveTextContent('In progress');
    await userEvent.click(within(form.dialog).getByRole('button', { name: 'Cancel' }));
    expect(goalApi.createGoal).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Create goal' }));
    form = await statusOfForm();
    expect(form.status).toHaveTextContent('Not started');
  });

  it('draws a card with its code, dream, steps, progress and View (FR-145-11)', async () => {
    await show([deposit], 'board');
    const card = screen.getByRole('article');
    expect(within(card).getByText('G-001')).toBeInTheDocument();
    expect(within(card).getByText('Own a home · 0 of 0 steps')).toBeInTheDocument();
    expect(within(card).getByText('40%')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'View goal' })).toBeInTheDocument();
    expect(within(card).getByRole('combobox', { name: 'Move to status' })).toBeInTheDocument();
  });

  it('shows a shared path once above the table (FR-145-19)', async () => {
    await show();
    const shared = document.querySelector('.table-shared') as HTMLElement;
    expect(within(shared).getByRole('link', { name: 'Own a home' })).toBeInTheDocument();
    const row = screen.getByRole('button', { name: 'Get an offer' }).closest('tr') as HTMLElement;
    expect(within(row).queryByRole('link', { name: 'Own a home' })).not.toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'View goal' })).toBeInTheDocument();
  });

  it('keeps each path when the rows differ, and the chosen density (FR-145-19, FR-145-24)', async () => {
    await show([deposit, paper]);
    expect(document.querySelector('.table-shared')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Columns' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Compact' }));
    expect(localStorage.getItem('vms-density-goals')).toBe('"compact"');
    expect(document.querySelector('.planning-list-card')).toHaveClass('planning-list-card--compact');
  });
});
