import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as idealPartnerProfileApi from '../api/idealPartnerProfileApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import * as workStyleProfileApi from '../api/workStyleProfileApi';
import { mockArchiveApi } from '../test/archive';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aStep, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import { StepsPage } from './StepsPage';

vi.mock('../api/archiveApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/idealPartnerProfileApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');
vi.mock('../api/workStyleProfileApi');

const compare = aStep({ id: 1, code: 'S-001', goalId: 1, title: 'Compare loans', sequenceNumber: 1, complex: true });
const apply = aStep({ id: 2, code: 'S-002', goalId: 1, title: 'Apply', sequenceNumber: 2 });
const read = aStep({ id: 3, code: 'S-003', goalId: 2, title: 'Read papers', sequenceNumber: 1 });

async function show(steps = [compare, apply], view?: 'board') {
  vi.mocked(stepApi.listSteps).mockResolvedValue(steps);
  if (view) localStorage.setItem('vms-view-steps', JSON.stringify(view));
  renderPage(<StepsPage />);
  await screen.findByText(steps[0].title);
}

describe('Steps board and list (BRD V145)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockArchiveApi();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, idealPartnerProfileApi, stepApi, taskApi, visionAreaApi]);
    vi.mocked(workStyleProfileApi.getWorkStyleProfile).mockResolvedValue({ dominant: null } as never);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 1, dreamId: 1, title: 'Save a deposit' }), aGoal({ id: 2, dreamId: 1, title: 'Concept note' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, visionAreaId: 1, title: 'Own a home' })]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' })]);
  });

  it('offers quick create on the board, and gives the form the status of the column (FR-145-07)', async () => {
    localStorage.setItem('vms-board-folded-steps', '[]');
    await show(undefined, 'board');
    expect(screen.queryByRole('button', { name: 'Create step in Completed' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create step in Waiting' }));
    const dialog = await screen.findByRole('dialog');
    const more = within(dialog).getByRole('button', { name: /^More details/ });
    if (more.getAttribute('aria-expanded') !== 'true') await userEvent.click(more);
    expect(within(dialog).getByRole('combobox', { name: 'Status' })).toHaveTextContent('Waiting');
  });

  it('keeps Complex and "Break this into tasks" on the card (AC-145-06)', async () => {
    await show([compare], 'board');
    const card = screen.getByRole('article');
    expect(within(card).getByText('Complex')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Break this into tasks →' })).toHaveAttribute('href', '/tasks?stepId=1');
    expect(within(card).getByText('Save a deposit · Seq 1 · 0 tasks')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'View step' })).toBeInTheDocument();
  });

  it('shows the path once for steps of one goal, and on each row for two (AC-145-07)', async () => {
    await show();
    expect(within(document.querySelector('.table-shared') as HTMLElement).getByRole('link', { name: 'Save a deposit' })).toBeInTheDocument();
    const row = screen.getByRole('button', { name: 'Apply' }).closest('tr') as HTMLElement;
    expect(within(row).queryByRole('link', { name: 'Save a deposit' })).not.toBeInTheDocument();
  });

  it('keeps each path for two goals', async () => {
    await show([compare, read]);
    expect(document.querySelector('.table-shared')).toBeNull();
  });
});
