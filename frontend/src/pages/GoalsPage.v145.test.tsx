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
import { aDream, aGoal, aStep, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import { GoalsPage } from './GoalsPage';

vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/obstacleApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const first = aGoal({ id: 1, code: 'G-001', dreamId: 1, title: 'Concept note' });
const second = aGoal({ id: 2, code: 'G-002', dreamId: 1, title: 'Workshop' });
const other = aGoal({ id: 3, code: 'G-003', dreamId: 2, title: 'Run a marathon' });

async function show(goals = [first, second], view?: 'board') {
  vi.mocked(goalApi.listGoals).mockResolvedValue(goals);
  if (view) localStorage.setItem('vms-view-goals', JSON.stringify(view));
  renderPage(<GoalsPage />);
  await screen.findByRole('button', { name: goals[0].title });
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
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      aDream({ id: 1, visionAreaId: 1, title: 'Researcher' }), aDream({ id: 2, visionAreaId: 1, title: 'Fit again' }),
    ]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 1, goalId: 1, status: 'COMPLETED' }), aStep({ id: 2, goalId: 1 })]);
  });

  it('offers quick create on every column but Completed (FR-145-07)', async () => {
    await show(undefined, 'board');
    for (const column of ['Not started', 'In progress', 'Waiting', 'Blocked', 'Paused']) {
      expect(screen.getByRole('button', { name: `Create goal in ${column}` })).toBeInTheDocument();
    }
    expect(screen.queryByRole('button', { name: 'Create goal in Completed' })).not.toBeInTheDocument();
  });

  it('opens the form with the status of the column, and forgets it when closed (FR-145-07)', async () => {
    await show(undefined, 'board');
    await userEvent.click(screen.getByRole('button', { name: 'Create goal in Waiting' }));
    let form = await statusOfForm();
    expect(form.status).toHaveTextContent('Waiting');
    await userEvent.click(within(form.dialog).getByRole('button', { name: 'Cancel' }));
    expect(goalApi.createGoal).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Create goal' }));
    form = await statusOfForm();
    expect(form.status).toHaveTextContent('Not started');
  });

  it('shows the dream, the steps done and a view button on a card (FR-145-11)', async () => {
    await show([first], 'board');
    const card = screen.getByRole('article');
    expect(within(card).getAllByText('Researcher').length).toBeGreaterThan(0);
    expect(within(card).getByText('1 of 2 steps')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'View goal' })).toBeInTheDocument();
  });

  it('shows a shared path once above the table (FR-145-19)', async () => {
    await show();
    const shared = document.querySelector('.table-shared') as HTMLElement;
    expect(within(shared).getByRole('link', { name: 'Researcher' })).toBeInTheDocument();
    const row = screen.getByRole('button', { name: 'Concept note' }).closest('tr') as HTMLElement;
    expect(within(row).queryByRole('link', { name: 'Researcher' })).not.toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'View goal' })).toBeInTheDocument();
  });

  it('keeps the path on each row when the rows differ (FR-145-19)', async () => {
    await show([first, other]);
    expect(document.querySelector('.table-shared')).toBeNull();
    const row = screen.getByRole('button', { name: 'Run a marathon' }).closest('tr') as HTMLElement;
    expect(within(row).getByRole('link', { name: 'Fit again' })).toBeInTheDocument();
  });

  it('keeps the chosen density for Goals only (FR-145-24)', async () => {
    await show();
    await userEvent.click(screen.getByRole('button', { name: 'Columns' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Compact' }));
    expect(document.querySelector('.planning-list-card')).toHaveClass('planning-list-card--compact');
    expect(localStorage.getItem('vms-density-goals')).toBe('"compact"');
    expect(localStorage.getItem('vms-density-tasks')).toBeNull();
  });

  it('takes the look of the Tasks page (FR-145-01)', async () => {
    await show();
    expect(document.documentElement.dataset.planningLook).toBe('on');
    expect(document.querySelector('.planning-page')).not.toBeNull();
  });
});
