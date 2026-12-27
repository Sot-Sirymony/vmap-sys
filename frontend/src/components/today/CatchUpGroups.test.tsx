import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dateMoveApi from '../../api/dateMoveApi';
import { renderPage } from '../../test/render';
import type { DailyPlanItem } from '../../types/vision';
import { CatchUpDialog } from './CatchUpDialog';

vi.mock('../../api/dateMoveApi');

const item = (id: number, title: string, goalId: number, goalTitle: string): DailyPlanItem => ({
  kind: 'TASK', id, code: `T-${id}`, title, owner: 'Me', priority: 'HIGH', dueDate: '2027-02-01', status: 'NOT_STARTED',
  overdue: true, dreamId: 1, dreamTitle: 'Research', goalId, goalTitle,
});

const items = [item(1, 'One', 10, 'Concept note'), item(2, 'Two', 10, 'Concept note'), item(3, 'Three', 20, 'Health'), item(4, 'Four', 30, 'Family')];

describe('Catch up in groups (V112, FR-112-17 to FR-112-21)', () => {
  const actions = { onDone: vi.fn(), onMove: vi.fn(), onSaveFocus: vi.fn(), onArchive: vi.fn(), archiveQuestion: vi.fn() };
  const onChanged = vi.fn();
  const open = () => renderPage(<CatchUpDialog today="2027-02-10" items={items} focus={[]} actions={actions}
    moveWindow={{ token: 'token', onChanged }} onClose={vi.fn()} />);

  beforeEach(() => {
    vi.clearAllMocks();
    const moved = {
      saved: true, days: 7, lastDay: '2027-02-08', leftOut: [], conflicts: [], commitmentStartDate: null, undoToken: 'signed',
      items: [1, 2].map((id) => ({ kind: 'TASK' as const, id, title: `${id}`, fromStart: null, toStart: null, fromEnd: '2027-02-01', toEnd: '2027-02-08' })),
    };
    vi.mocked(dateMoveApi.previewDateMove).mockResolvedValue(moved);
    vi.mocked(dateMoveApi.moveDates).mockResolvedValue(moved);
  });

  it('starts with one line for each goal', async () => {
    open();
    expect(await screen.findByText('4 late items in 3 goals')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: 'Move them together' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Sort it' })).toHaveLength(2);
  });

  it('moves a goal together, sorts one item by item, skips one and ends with what happened', async () => {
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Move them together' }));
    await waitFor(() => expect(dateMoveApi.previewDateMove).toHaveBeenLastCalledWith('token',
      expect.objectContaining({ kind: 'GOAL', id: 10, onlyLate: true })));
    await userEvent.click(await screen.findByRole('button', { name: 'Move 2 items' }));
    expect(await screen.findByText('2 late items in 2 goals')).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: 'Sort it' })[0]);
    expect(screen.getByRole('heading', { name: 'Three' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));

    await userEvent.click(await screen.findByRole('button', { name: 'Skip' }));
    const summary = await screen.findByTestId('catch-up-summary');
    expect(summary).toHaveTextContent('1 done');
    expect(summary).toHaveTextContent('2 moved');
    expect(summary).toHaveTextContent('1 skipped');
  });

  it('offers the window after a refused move, with the day that was asked for', async () => {
    actions.onMove.mockRejectedValue(new Error('A task is due later.'));
    open();
    await userEvent.click((await screen.findAllByRole('button', { name: 'Sort it' }))[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Move' }));
    await userEvent.click(screen.getByRole('button', { name: 'Tomorrow' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Other ways to move' }));
    await waitFor(() => expect(dateMoveApi.previewDateMove).toHaveBeenLastCalledWith('token',
      expect.objectContaining({ kind: 'TASK', id: 3, toDate: '2027-02-11', withChildren: false })));
  });
});
