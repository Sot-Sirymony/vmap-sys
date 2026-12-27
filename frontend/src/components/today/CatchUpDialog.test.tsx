import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DailyPlanItem } from '../../types/vision';
import { CatchUpDialog, type CatchUpActions } from './CatchUpDialog';
import { addDaysIso, nextMondayIso } from './todayModel';

const TODAY = '2026-12-19';
const item = (id: number, title: string, more: Partial<DailyPlanItem> = {}): DailyPlanItem => ({
  kind: 'TASK', id, code: `T-00${id}`, title, owner: 'Me', priority: 'MEDIUM', dueDate: '2026-12-10', status: 'NOT_STARTED',
  overdue: true, dreamId: 1, dreamTitle: 'Dream', ...more,
});

function open(items: DailyPlanItem[], focus: DailyPlanItem[] = []) {
  const actions: CatchUpActions = {
    onDone: vi.fn().mockResolvedValue(undefined), onMove: vi.fn().mockResolvedValue(undefined),
    onSaveFocus: vi.fn().mockResolvedValue(undefined), onArchive: vi.fn().mockResolvedValue(undefined),
    archiveQuestion: vi.fn().mockResolvedValue('Archiving "Old idea" also archives 2 tasks.'),
  };
  const onClose = vi.fn();
  render(<CatchUpDialog today={TODAY} items={items} focus={focus} actions={actions} onClose={onClose} />);
  return { actions, onClose };
}

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

describe('Catch up (V71, FR-71-11, FR-71-12)', () => {
  it('goes one item at a time and sums up what changed', async () => {
    const a = item(1, 'Call the bank');
    const b = item(2, 'Send the form');
    const c = item(3, 'Book a room');
    const d = item(4, 'Old idea', { kind: 'STEP' });
    const e = item(5, 'Maybe later');
    const { actions, onClose } = open([a, b, c, d, e]);

    expect(screen.getByText('1 of 5')).toBeInTheDocument();
    await click('Done');
    expect(actions.onDone).toHaveBeenCalledWith(a);

    await click('Move');
    expect(screen.getByText('Move it to when?')).toBeInTheDocument();
    await click('Next week');
    expect(actions.onMove).toHaveBeenCalledWith(b, nextMondayIso(TODAY));

    await click('Do today');
    await waitFor(() => expect(actions.onSaveFocus).toHaveBeenCalledWith([{ kind: 'TASK', id: 3 }]));

    await screen.findByText('4 of 5');
    await click('Archive');
    expect(await screen.findByText('Archiving "Old idea" also archives 2 tasks.')).toBeInTheDocument();
    expect(actions.onArchive).not.toHaveBeenCalled();
    await click('Archive');
    await waitFor(() => expect(actions.onArchive).toHaveBeenCalledWith(d));

    await screen.findByText('5 of 5');
    await click('Skip');
    expect(actions.onMove).toHaveBeenCalledTimes(1);

    expect(screen.getByText('All sorted. Here is what changed:')).toBeInTheDocument();
    for (const line of ['1 done', '1 added to your focus', '1 moved', '1 archived', '1 skipped']) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    await click('Back to Today');
    expect(onClose).toHaveBeenCalled();
  });

  it('moves to tomorrow or a picked date', async () => {
    const a = item(1, 'A');
    const b = item(2, 'B');
    const { actions } = open([a, b]);
    await click('Move');
    await click('Tomorrow');
    expect(actions.onMove).toHaveBeenCalledWith(a, addDaysIso(TODAY, 1));

    await click('Move');
    await click('Pick a date');
    const date = screen.getByLabelText('New date');
    await userEvent.clear(date);
    await userEvent.type(date, '2027-01-15');
    await click('Move');
    expect(actions.onMove).toHaveBeenLastCalledWith(b, '2027-01-15');
  });

  it('asks which to replace when Focus already holds three (BR-71-06)', async () => {
    const late = item(9, 'Late one');
    const focus = [item(1, 'F1', { dueDate: TODAY }), item(2, 'F2', { dueDate: TODAY }), item(3, 'F3', { dueDate: TODAY })];
    const { actions } = open([late], focus);
    await click('Do today');
    expect(screen.getByTestId('focus-full')).toBeInTheDocument();
    await click('Replace "F2"');
    await waitFor(() => expect(actions.onSaveFocus).toHaveBeenCalledWith([focus[0], focus[2], { kind: 'TASK', id: 9 }]));
  });

  it('keeps the item when archiving fails, with Try again', async () => {
    const { actions } = open([item(1, 'A')]);
    vi.mocked(actions.onArchive).mockRejectedValueOnce(new Error('Server busy'));
    await click('Archive');
    expect(await screen.findByText(/Not saved\. Server busy/)).toBeInTheDocument();
    expect(screen.getByText('1 of 1')).toBeInTheDocument();
    await click('Try again');
    await waitFor(() => expect(screen.getByText('All sorted. Here is what changed:')).toBeInTheDocument());
  });

  it('counts a move only when it is saved (FR-112-01 to FR-112-03)', async () => {
    const { actions } = open([item(1, 'A'), item(2, 'B')]);
    vi.mocked(actions.onMove).mockRejectedValueOnce(new Error('A task is due later'));
    await click('Move');
    await click('Tomorrow');
    expect(await screen.findByText(/Not saved\. A task is due later/)).toBeInTheDocument();
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    await click('Back');
    await click('Skip');
    await click('Skip');
    for (const line of ['0 moved', '1 skipped', '1 not changed']) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
  });

  it('waits for Done to be saved, and Try again sends it again', async () => {
    const { actions } = open([item(1, 'A')]);
    let refuse: (reason: Error) => void = () => {};
    vi.mocked(actions.onDone).mockReturnValueOnce(new Promise((_, reject) => { refuse = reject; }));
    await click('Done');
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled();
    expect(screen.getByText('1 of 1')).toBeInTheDocument();
    refuse(new Error('Server busy'));
    await screen.findByText(/Not saved\. Server busy/);
    await click('Try again');
    expect(await screen.findByText('1 done')).toBeInTheDocument();
    expect(actions.onDone).toHaveBeenCalledTimes(2);
  });
});
