import { screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dateMoveApi from '../../api/dateMoveApi';
import type { DateMoveResult, MovedItem } from '../../api/dateMoveApi';
import { renderPage } from '../../test/render';
import { MoveDatesDialog } from './MoveDatesDialog';

vi.mock('../../api/dateMoveApi');

const moved = (kind: MovedItem['kind'], id: number, title: string): MovedItem => ({
  kind, id, title, fromStart: null, toStart: null, fromEnd: '2027-02-28', toEnd: '2027-03-14',
});

const result = (more: Partial<DateMoveResult> = {}): DateMoveResult => ({
  saved: false, days: 14, lastDay: '2027-03-14',
  items: [moved('GOAL', 3, 'Concept note'), moved('STEP', 4, 'Search'), moved('TASK', 5, 'PubMed'), moved('TASK', 6, 'Scholar')],
  leftOut: [{ kind: 'TASK', id: 7, title: 'Old', reason: 'FINISHED' }], conflicts: [], commitmentStartDate: null, undoToken: null, ...more,
});

const conflict = {
  blocking: true,
  parent: { kind: 'STEP' as const, id: 4, title: 'Search', endDate: '2027-03-01' },
  child: { kind: 'TASK' as const, id: 5, title: 'PubMed', endDate: '2027-03-10' },
  fixedSchedule: false, canExtend: true, canInclude: true,
};

describe('MoveDatesDialog (V112, FR-112-09 to FR-112-15)', () => {
  const onClose = vi.fn();
  const onChanged = vi.fn();
  function Host({ kind }: Readonly<{ kind: 'GOAL' | 'TASK' }>) {
    const [shown, setShown] = useState(true);
    return shown ? (
      <MoveDatesDialog token="token" today="2027-02-10" target={{ kind, id: 3, title: 'Concept note' }}
        onClose={() => { onClose(); setShown(false); }} onChanged={onChanged} />
    ) : null;
  }
  const open = (kind: 'GOAL' | 'TASK' = 'GOAL') => renderPage(<Host kind={kind} />);
  const lastAsked = () => vi.mocked(dateMoveApi.previewDateMove).mock.lastCall?.[1];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dateMoveApi.previewDateMove).mockResolvedValue(result());
    vi.mocked(dateMoveApi.moveDates).mockResolvedValue(result({ saved: true, undoToken: 'signed' }));
    vi.mocked(dateMoveApi.undoDateMove).mockResolvedValue({ restored: 4, kept: [] });
  });

  it('says what moves in one sentence before anything is saved', async () => {
    open();
    expect(await screen.findByText(/1 goal, 1 step and 2 tasks move 14 days later\./)).toBeInTheDocument();
    expect(screen.getByText(/The last day becomes/)).toBeInTheDocument();
    expect(dateMoveApi.moveDates).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Show all dates' }));
    expect(screen.getByText(/stays \(finished\)/)).toBeInTheDocument();
  });

  it('asks again for each choice', async () => {
    open();
    await screen.findByText(/move 14 days later/);
    await userEvent.click(screen.getByRole('button', { name: 'Next Monday' }));
    await waitFor(() => expect(lastAsked()).toMatchObject({ toDate: '2027-02-15', anchorItem: false, withChildren: true }));
    await userEvent.click(screen.getByRole('radio', { name: 'Only this' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Only what is late' }));
    await waitFor(() => expect(lastAsked()).toMatchObject({ withChildren: false, onlyLate: true }));
  });

  it('saves, closes and offers one Undo', async () => {
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Move 4 items' }));
    expect(onClose).toHaveBeenCalled();
    expect(onChanged).toHaveBeenCalledTimes(1);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(dateMoveApi.undoDateMove).toHaveBeenCalledWith('token', 'signed'));
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(2));
  });

  it('names what an Undo had to leave', async () => {
    vi.mocked(dateMoveApi.undoDateMove).mockResolvedValue({ restored: 3, kept: [{ kind: 'TASK', id: 5, title: 'PubMed', startDate: null, endDate: '2027-04-01' }] });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Move 4 items' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByText(/These could not be put back: PubMed/)).toBeInTheDocument();
  });

  it('keeps the move off until a date that does not fit has an answer', async () => {
    vi.mocked(dateMoveApi.previewDateMove).mockResolvedValue(result({ conflicts: [conflict] }));
    open();
    expect(await screen.findByTestId('move-conflict')).toHaveTextContent('after the end of “Search”');
    expect(screen.getByRole('button', { name: 'Move 4 items' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Move it too' }));
    await waitFor(() => expect(lastAsked()?.include).toEqual([{ kind: 'TASK', id: 5 }]));
    await userEvent.click(await screen.findByRole('button', { name: /Extend “Search”/ }));
    await waitFor(() => expect(lastAsked()?.extend).toEqual([{ kind: 'STEP', id: 4 }]));
    await userEvent.click(await screen.findByRole('button', { name: 'Choose another date' }));
    expect(screen.getByLabelText('New date')).toBeInTheDocument();
  });

  it('asks a task only how far, and shows why a preview failed', async () => {
    vi.mocked(dateMoveApi.previewDateMove).mockRejectedValue(new Error('Nothing here has a date to move.'));
    open('TASK');
    expect(await screen.findByText('Nothing here has a date to move.')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });
});
