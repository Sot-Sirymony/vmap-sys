import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentLocation, renderPage } from '../../test/render';
import type { TaskItem } from '../../types/vision';
import { PutFirstTaskButton } from './PutFirstTaskButton';
import { findFirstOpenTask, putTaskOnToday } from './firstTask';

vi.mock('./firstTask', async (original) => ({
  ...(await original<typeof import('./firstTask')>()),
  findFirstOpenTask: vi.fn(),
  putTaskOnToday: vi.fn(),
}));

const task = { id: 7, title: 'Search PubMed' } as TaskItem;

describe('Put my first task on Today (V71, FR-71-06 to FR-71-08)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('adds the first open task and opens Today with it highlighted', async () => {
    vi.mocked(findFirstOpenTask).mockResolvedValue(task);
    vi.mocked(putTaskOnToday).mockResolvedValue('added');
    renderPage(<PutFirstTaskButton token="token" dreamId={1} />);

    const button = await screen.findByRole('button', { name: 'Put my first task on Today' });
    expect(button).toHaveAttribute('title', 'Adds "Search PubMed" to your focus for today');
    await userEvent.click(button);
    await waitFor(() => expect(currentLocation()).toBe('/today?highlight=TASK-7'));
  });

  it('asks Today to choose when Focus is full', async () => {
    vi.mocked(findFirstOpenTask).mockResolvedValue(task);
    vi.mocked(putTaskOnToday).mockResolvedValue('full');
    renderPage(<PutFirstTaskButton token="token" dreamId={1} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Put my first task on Today' }));
    await waitFor(() => expect(currentLocation()).toBe('/today?focusAdd=7'));
  });

  it('shows the fallback when the plan has no open task', async () => {
    vi.mocked(findFirstOpenTask).mockResolvedValue(null);
    renderPage(<PutFirstTaskButton token="token" dreamId={1} fallback={<span>Go to Today</span>} />);
    expect(await screen.findByText('Go to Today')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Put my first task on Today' })).not.toBeInTheDocument();
  });

  it('says when it could not add the task', async () => {
    vi.mocked(findFirstOpenTask).mockResolvedValue(task);
    vi.mocked(putTaskOnToday).mockRejectedValue(new Error('Unable to save this.'));
    renderPage(<PutFirstTaskButton token="token" dreamId={1} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Put my first task on Today' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save this.');
  });
});
