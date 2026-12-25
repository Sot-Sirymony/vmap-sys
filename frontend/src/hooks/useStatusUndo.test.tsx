import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useToast } from '../context/ToastContext';
import { aTask } from '../test/builders';
import { renderPage } from '../test/render';
import { ChangedElsewhere, undoStatusChange, type StatusChange } from '../utils/statusChange';
import { useStatusUndo } from './useStatusUndo';

vi.mock('../utils/statusChange', async (original) => ({ ...await original<typeof import('../utils/statusChange')>(), undoStatusChange: vi.fn() }));

const before = aTask({ id: 3, title: 'Call the bank', status: 'NOT_STARTED' });
const change: StatusChange = { kind: 'TASK', before, after: { ...before, status: 'COMPLETED' } };
const settled = vi.fn();

function Page({ of = change }: Readonly<{ of?: StatusChange | null }>) {
  const offerUndo = useStatusUndo('token');
  const { showToast, pageChanged } = useToast();
  return (
    <>
      <button type="button" onClick={() => offerUndo('It is done', of, settled)}>Do it</button>
      <button type="button" onClick={() => showToast('Complete the step too?', { followUp: true, action: { label: 'Yes', onClick: () => undefined } })}>Ask</button>
      <button type="button" onClick={pageChanged}>Go on</button>
    </>
  );
}

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

/** V100 (FR-100-20 to FR-100-23, D-100-5). */
describe('useStatusUndo', () => {
  beforeEach(() => vi.clearAllMocks());

  it('undoes, says so, and takes away the question that followed', async () => {
    vi.mocked(undoStatusChange).mockResolvedValue();
    renderPage(<Page />);
    await press('Do it');
    await press('Ask');
    expect(screen.getByText('It is done')).toBeInTheDocument();
    await press('Undo');
    expect(await screen.findByText('Undone: Call the bank')).toBeInTheDocument();
    expect(undoStatusChange).toHaveBeenCalledWith('token', change);
    expect(settled).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Complete the step too?')).not.toBeInTheDocument();
  });

  it('says that it was changed elsewhere, and reads the page again', async () => {
    vi.mocked(undoStatusChange).mockRejectedValue(new ChangedElsewhere());
    renderPage(<Page />);
    await press('Do it');
    await press('Undo');
    expect(await screen.findByText('"Call the bank" was changed elsewhere, so nothing was undone.')).toBeInTheDocument();
    expect(settled).toHaveBeenCalledWith(false);
  });

  it('keeps the way back when the server could not be reached', async () => {
    vi.mocked(undoStatusChange).mockRejectedValueOnce(new Error('No connection')).mockResolvedValue();
    renderPage(<Page />);
    await press('Do it');
    await press('Undo');
    expect(await screen.findByText('No connection')).toBeInTheDocument();
    await press('Try again');
    await waitFor(() => expect(settled).toHaveBeenCalledWith(true));
  });

  it('goes away with the page, and is left out when there is nothing to go back to', async () => {
    const { unmount } = renderPage(<Page />);
    await press('Do it');
    await press('Go on');
    expect(screen.queryByText('It is done')).not.toBeInTheDocument();
    unmount();
    renderPage(<Page of={null} />);
    await press('Do it');
    expect(screen.getByText('It is done')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });
});
