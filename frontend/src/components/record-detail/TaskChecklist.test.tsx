import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as checklistApi from '../../api/checklistApi';
import { renderPage } from '../../test/render';
import { TaskChecklist } from './TaskChecklist';

vi.mock('../../api/checklistApi');

/** BRD 44 (FR-03) — the checklist inside a task. */
describe('TaskChecklist', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(checklistApi.getChecklist).mockResolvedValue({
      taskId: 5, done: 1, total: 2,
      items: [{ id: 1, position: 0, title: 'Find a course', done: true }, { id: 2, position: 1, title: 'Book a session', done: false }],
    });
    vi.mocked(checklistApi.saveChecklist).mockImplementation(async (_token, taskId, items) => ({
      taskId, done: items.filter((item) => item.done).length, total: items.length,
      items: items.map((item, position) => ({ id: position + 1, position, title: item.title, done: item.done })),
    }));
  });

  it('shows the count, ticks, reorders, adds and removes items, saving the whole list each time', async () => {
    const user = userEvent.setup();
    renderPage(<TaskChecklist token="token" taskId={5} />);
    expect(await screen.findByText(/1 of 2 done/)).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Done: Book a session' }));
    await waitFor(() => expect(checklistApi.saveChecklist).toHaveBeenLastCalledWith('token', 5, [
      { title: 'Find a course', done: true }, { title: 'Book a session', done: true },
    ]));

    await user.click(screen.getByRole('button', { name: 'Move up: Book a session' }));
    await waitFor(() => expect(checklistApi.saveChecklist).toHaveBeenLastCalledWith('token', 5, [
      { title: 'Book a session', done: true }, { title: 'Find a course', done: true },
    ]));

    await user.type(screen.getByRole('textbox', { name: 'New checklist item' }), 'Do the exercises');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(checklistApi.saveChecklist).toHaveBeenLastCalledWith('token', 5, expect.arrayContaining([
      { title: 'Do the exercises', done: false },
    ])));

    await user.click(screen.getByRole('button', { name: 'Remove: Find a course' }));
    await waitFor(() => expect(checklistApi.saveChecklist).toHaveBeenLastCalledWith('token', 5, [
      { title: 'Book a session', done: true }, { title: 'Do the exercises', done: false },
    ]));
  });

  it('is read-only for a coach or an archived task', async () => {
    renderPage(<TaskChecklist token="token" taskId={5} readOnly />);
    expect(await screen.findByText('Find a course')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'New checklist item' })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Done: Find a course' })).toBeDisabled();
  });
});
