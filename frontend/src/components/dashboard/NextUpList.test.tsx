import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import { stubScreen } from '../../test/screenSize';
import { NextUpList, type NextUpTask } from './NextUpList';

const today = '2026-12-23';
const tasks: NextUpTask[] = [
  { id: 1, title: 'Call the bank', context: 'T-001', priority: 'CRITICAL', dueDate: today, status: 'NOT_STARTED' },
  { id: 2, title: 'Send the forms', context: 'T-002', priority: 'LOW', dueDate: '2026-12-20', status: 'BLOCKED', blockerReason: 'No signature' },
];

describe('NextUpList on a phone (V89, FR-89-05, FR-89-07)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('has a round circle inside its own tick button', async () => {
    stubScreen(360);
    const onComplete = vi.fn();
    renderPage(<NextUpList tasks={tasks} today={today} onComplete={onComplete} onOpen={vi.fn()} />);
    const tick = screen.getByRole('checkbox', { name: 'Mark Call the bank as done' });
    expect(tick).toHaveClass('next-tick');
    expect(tick.querySelector('.next-tick-circle')).not.toBeNull();
    await userEvent.click(tick);
    expect(onComplete).toHaveBeenCalledWith(tasks[0]);
  });

  it('shows the title, priority, date and state, says the code, and opens the record', async () => {
    stubScreen(360);
    const onOpen = vi.fn();
    renderPage(<NextUpList tasks={tasks} today={today} onComplete={vi.fn()} onOpen={onOpen} sourceOf={(id) => (id === 2 ? 'From obstacle: Papers' : undefined)} />);
    const rows = screen.getAllByRole('listitem');
    expect(within(rows[0]).getByText('3 days late')).toBeInTheDocument();
    expect(within(rows[0]).getByText('Blocked')).toBeInTheDocument();
    expect(within(rows[0]).getByText('From obstacle: Papers')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Critical')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Call the bank , T-001' }));
    expect(onOpen).toHaveBeenCalledWith(tasks[0]);
  });

  it('keeps the wide rows without a way to open one, and has no tick when read only', () => {
    stubScreen(360);
    const { unmount } = renderPage(<NextUpList tasks={tasks} today={today} />);
    expect(screen.getByText('T-001')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    unmount();
    renderPage(<NextUpList tasks={tasks} today={today} onComplete={vi.fn()} onOpen={vi.fn()} readOnly />);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('keeps the wide rows from 600 px', () => {
    stubScreen(768);
    renderPage(<NextUpList tasks={tasks} today={today} onComplete={vi.fn()} onOpen={vi.fn()} />);
    expect(screen.getByText('T-001')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Call the bank/ })).not.toBeInTheDocument();
  });
});
