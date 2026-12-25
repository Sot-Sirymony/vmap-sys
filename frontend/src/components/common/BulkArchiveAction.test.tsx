import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { BulkArchiveAction } from './BulkArchiveAction';

const items = [
  { id: 1, archived: false },
  { id: 2, archived: true },
  { id: 3, archived: true },
];

function renderAction(selected: number[]) {
  const handlers = {
    onSelectionChange: vi.fn(),
    onArchive: vi.fn().mockImplementation((ids: number[]) => Promise.resolve({ done: ids, failed: [] })),
    onRestore: vi.fn().mockImplementation((ids: number[]) => Promise.resolve({ done: ids, failed: [] })),
    onDeletePermanently: vi.fn().mockImplementation((ids: number[]) => Promise.resolve({ done: ids, failed: [] })),
  };
  render(<BulkArchiveAction selectedIds={new Set(selected)} items={items} entityLabel="goals" singularLabel="goal" {...handlers} />);
  return handlers;
}

describe('BulkArchiveAction', () => {
  it('offers only archive when every selected row is active', () => {
    renderAction([1]);
    expect(screen.getByRole('button', { name: 'Archive selected (1)' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Restore selected/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Delete permanently/ })).not.toBeInTheDocument();
  });

  it('restores only the archived part of a mixed selection', async () => {
    const { onRestore, onArchive } = renderAction([1, 2, 3]);
    await userEvent.click(screen.getByRole('button', { name: 'Restore selected (2)' }));
    await userEvent.click(screen.getByRole('button', { name: 'Restore' }));
    expect(onRestore).toHaveBeenCalledWith([2, 3]);
    expect(onArchive).not.toHaveBeenCalled();
  });

  it('permanently deletes archived rows only after confirmation', async () => {
    const { onDeletePermanently } = renderAction([2, 3]);
    await userEvent.click(screen.getByRole('button', { name: 'Delete permanently (2)' }));
    expect(screen.getByText(/This cannot be undone/)).toBeInTheDocument();
    expect(onDeletePermanently).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Delete permanently' }));
    expect(onDeletePermanently).toHaveBeenCalledWith([2, 3]);
  });

  it('V94 (AC-94-07): lists the records that failed and tries only those again', async () => {
    const rows = [
      { id: 1, archived: false, code: 'G-001', title: 'Learn AI tools' },
      { id: 2, archived: false, code: 'G-002', title: 'Write a note' },
      { id: 3, archived: false, code: 'G-003', title: 'Present it' },
    ];
    const onArchive = vi.fn()
      .mockResolvedValueOnce({ done: [1, 3], failed: [{ id: 2, reason: 'Goal has open steps.' }] })
      .mockResolvedValueOnce({ done: [2], failed: [] });
    function Page() {
      const [selected, setSelected] = useState(new Set([1, 2, 3]));
      return (
        <>
          <p>Selected: {[...selected].join(',')}</p>
          <BulkArchiveAction selectedIds={selected} onSelectionChange={setSelected} items={rows} entityLabel="goals" singularLabel="goal" onArchive={onArchive} />
        </>
      );
    }
    render(<Page />);
    await userEvent.click(screen.getByRole('button', { name: 'Archive selected (3)' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));

    const dialog = within(screen.getByRole('dialog'));
    expect(await dialog.findByText('2 of 3 archived.')).toBeInTheDocument();
    expect(dialog.getByRole('listitem')).toHaveTextContent('G-002 · Write a note: Goal has open steps.');
    expect(screen.getByText('Selected: 2')).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Close' })).toBeInTheDocument();

    await userEvent.click(dialog.getByRole('button', { name: 'Try again' }));
    expect(onArchive).toHaveBeenLastCalledWith([2]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Selected:')).toBeInTheDocument();
  });

  it('V94: says in the question why nothing was archived when the whole request fails', async () => {
    const { onArchive, onSelectionChange } = renderAction([1]);
    onArchive.mockRejectedValueOnce(new Error('Your account cannot do this.'));
    await userEvent.click(screen.getByRole('button', { name: 'Archive selected (1)' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    await expectErrorInDialog('Your account cannot do this.');
    expect(onSelectionChange).not.toHaveBeenCalled();
  });
});
