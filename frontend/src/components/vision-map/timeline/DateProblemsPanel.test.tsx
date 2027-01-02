import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DateChange } from '../../../hooks/useTimelineReschedule';
import { toDay, type TimelineRow } from '../../../utils/timeline';
import { findDateProblems } from './dateProblems';
import { DateProblemsPanel } from './DateProblemsPanel';
import { pinToday } from '../../../test/pinnedDay';

const TODAY = toDay('2026-03-02');
const row = (key: string, start: string, end: string, more: Partial<TimelineRow> = {}) => {
  const [kind, id] = key.split('-');
  return {
    key, kind, id: Number(id), dreamId: 1, depth: 0, parentKey: null, code: key, title: key, start: toDay(start), end: toDay(end),
    startWorkedOut: null, endWorkedOut: null, status: 'NOT_STARTED', overdueDays: 0, overrunFrom: null, archived: false, ...more,
  } as TimelineRow;
};

pinToday('2026-12-30T09:00:00');

describe('Date problems (V112, FR-112-26 to 28)', () => {
  it('finds early starts and sets the start the button names', async () => {
    const onFix = vi.fn<(change: DateChange) => Promise<void>>().mockResolvedValue(undefined);
    const rows = [
      row('goal-1', '2026-03-10', '2026-04-30'),
      row('step-2', '2026-03-05', '2026-03-20', { parentKey: 'goal-1' }),
      row('step-3', '2026-03-15', '2026-03-30', { parentKey: 'goal-1', startsAfterKey: 'step-2' }),
      row('task-4', '2026-03-12', '2026-03-18', { parentKey: 'step-3' }),
    ];
    render(<DateProblemsPanel problems={findDateProblems(rows)} today={TODAY} readOnly={false} onOpen={vi.fn()} onFix={onFix} />);

    expect(screen.getByRole('heading', { name: 'Starts before what it belongs to (2)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Starts before what it waits for (1)' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Start on Tue, Mar 10' }));
    expect(onFix).toHaveBeenLastCalledWith({ kind: 'step', id: 2, startDate: '2026-03-10' });
    await userEvent.click(screen.getByRole('button', { name: 'Start on Sun, Mar 15' }));
    expect(onFix).toHaveBeenLastCalledWith({ kind: 'task', id: 4, startDate: '2026-03-15', dueDate: '2026-03-18' });
  });

  it('offers Tomorrow, Next Monday and Other date for a late item, and says what a fix would leave wrong', async () => {
    const onFix = vi.fn<(change: DateChange) => Promise<void>>().mockResolvedValue(undefined);
    const onMoveDates = vi.fn();
    const rows = [
      row('goal-1', '2026-02-01', '2026-03-03'),
      row('step-2', '2026-02-02', '2026-02-20', { parentKey: 'goal-1', overdueDays: 10 }),
    ];
    render(<DateProblemsPanel problems={findDateProblems(rows)} today={TODAY} readOnly={false} onOpen={vi.fn()}
      onFix={onFix} onMoveDates={onMoveDates} />);

    await userEvent.click(screen.getByRole('button', { name: 'Tomorrow' }));
    expect(onFix).toHaveBeenLastCalledWith({ kind: 'step', id: 2, targetDate: '2026-03-03' });
    await userEvent.click(screen.getByRole('button', { name: 'Next Monday (6 days after its goal)' }));
    expect(onFix).toHaveBeenLastCalledWith({ kind: 'step', id: 2, targetDate: '2026-03-09' });
    await userEvent.click(screen.getByRole('button', { name: 'Other date…' }));
    expect(onMoveDates).toHaveBeenCalledWith(rows[1]);
  });

  it('offers no fix into the past or before what is under the item', () => {
    const rows = [
      row('goal-1', '2026-01-01', '2026-02-01'),
      row('step-2', '2026-01-02', '2026-04-01', { parentKey: 'goal-1', overrunFrom: toDay('2026-02-02') }),
    ];
    render(<DateProblemsPanel problems={findDateProblems(rows)} today={TODAY} readOnly={false} onOpen={vi.fn()} onFix={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /^Move to/ })).not.toBeInTheDocument();
  });
});
