import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { expectErrorInDialog } from '../../test/dialogErrors';
import type { DailyPlanItem } from '../../types/vision';
import { TodayRow } from './TodayRow';

const TODAY = '2026-12-19';
const blocked: DailyPlanItem = {
  kind: 'TASK', id: 4, code: 'T-004', title: 'Book the venue', owner: 'Me', priority: 'HIGH', dueDate: TODAY, status: 'BLOCKED',
  overdue: false, dreamId: 1, dreamTitle: 'Run a workshop',
};

function renderRow(item: DailyPlanItem, more: Partial<Parameters<typeof TodayRow>[0]> = {}) {
  const actions = { onDone: vi.fn(), onStart: vi.fn(), onMove: vi.fn(), onBlocked: vi.fn(), onOpen: vi.fn(),
    onGetHelp: vi.fn(), onBreakDown: vi.fn(), onUnblock: vi.fn() };
  render(<MemoryRouter><ul><TodayRow item={item} today={TODAY} {...actions} {...more} /></ul></MemoryRouter>);
  return actions;
}

describe('stuck actions on Today (V71, FR-71-14)', () => {
  it('offers Get help, Break into smaller tasks and Unblock, in that order, on a blocked task in any group', async () => {
    const actions = renderRow(blocked, { group: 'focus' });
    const stuck = screen.getByTestId('stuck-actions');
    expect(within(stuck).getAllByRole('button').map((button) => button.textContent))
      .toEqual(['Get help', 'Break into smaller tasks', 'Unblock']);

    await userEvent.click(within(stuck).getByRole('button', { name: 'Break into smaller tasks' }));
    expect(actions.onBreakDown).toHaveBeenCalledWith(blocked);
    await userEvent.click(within(stuck).getByRole('button', { name: 'Get help' }));
    expect(actions.onGetHelp).toHaveBeenCalledWith(blocked);
  });

  it('does not offer Break into smaller tasks for a step', () => {
    renderRow({ ...blocked, kind: 'STEP' }, { group: 'stuck' });
    const stuck = screen.getByTestId('stuck-actions');
    expect(within(stuck).getAllByRole('button').map((button) => button.textContent)).toEqual(['Get help', 'Unblock']);
  });

  it('shows no stuck actions on a task that is not blocked', () => {
    renderRow({ ...blocked, status: 'IN_PROGRESS' }, { group: 'focus' });
    expect(screen.queryByTestId('stuck-actions')).not.toBeInTheDocument();
  });
});

describe('the date box kept where the Move dates window is not (V94, FR-94-40)', () => {
  it('shows a refused date in the box and keeps what was typed', async () => {
    renderRow(blocked, { moveOnly: true, onMoveInDialog: () => Promise.reject(new Error('The server said no.')) });
    await userEvent.click(screen.getByRole('button', { name: /actions for Book the venue/i }));
    await userEvent.click(screen.getByRole('menuitem', { name: /pick a date/ }));
    fireEvent.change(screen.getByLabelText('New date'), { target: { value: '2027-01-08' } });

    await userEvent.click(screen.getByRole('button', { name: 'Move' }));

    await expectErrorInDialog('The server said no.');
    expect(screen.getByLabelText('New date')).toHaveValue('2027-01-08');
  });
});
