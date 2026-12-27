import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectErrorInDialog, serve } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import { FollowUpDialog } from '../communication/FollowUpDialog';
import { useAnswerDialog } from './useAnswerDialog';

function Answering({ onChanged }: Readonly<{ onChanged: () => void }>) {
  const answering = useAnswerDialog('token', onChanged);
  return (
    <>
      <button type="button" onClick={() => answering.answer({
        target: { messageId: 4 }, who: 'Dara', about: 'No budget', partnerId: 5, obstacleId: 44,
      })}>Open</button>
      {answering.dialog}
    </>
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('They answered (V106 FR-106-01 to 07)', () => {
  async function opened(onChanged = vi.fn()) {
    renderPage(<Answering onChanged={onChanged} />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    return within(screen.getByRole('dialog', { name: 'Dara answered' }));
  }

  it('saves a yes in one press, then offers what follows and Undo', async () => {
    const server = serve({ 'POST communication-messages/4/answer': { changes: [], undo: { changes: [] } } });
    const onChanged = vi.fn();
    const dialog = await opened(onChanged);
    await userEvent.click(dialog.getByRole('button', { name: 'Will help' }));
    expect(server.sent).toHaveBeenCalledWith('POST', 'communication-messages/4/answer');
    expect(await dialog.findByRole('link', { name: 'Write down what was agreed' })).toHaveAttribute('href', '/partners/5?log=1');
    expect(dialog.getByRole('link', { name: 'Close the obstacle' })).toHaveAttribute('href', '/obstacles?close=44');
    expect(onChanged).toHaveBeenCalled();
    await userEvent.click(dialog.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(server.sent).toHaveBeenCalledWith('POST', 'communication-messages/4/answer/undo');
  });

  it('asks for a date when the answer is not now', async () => {
    const server = serve({ 'POST communication-messages/4/answer': { changes: [], undo: { changes: [] } } });
    const dialog = await opened();
    await userEvent.click(dialog.getByRole('button', { name: 'Not now' }));
    expect(server.sent).not.toHaveBeenCalled();
    await userEvent.click(dialog.getByRole('button', { name: '2 weeks' }));
    expect(await dialog.findByText(/Nothing will remind you before/)).toBeInTheDocument();
  });

  it('shows a refusal in the window and keeps what was typed', async () => {
    const server = serve({});
    const dialog = await opened();
    server.refuse('This message has not been sent yet, so there is no answer to write down.');
    await userEvent.type(dialog.getByRole('textbox'), 'Next month');
    await userEvent.click(dialog.getByRole('button', { name: 'Cannot help' }));
    await expectErrorInDialog('This message has not been sent yet, so there is no answer to write down.');
    expect(dialog.getByRole('textbox')).toHaveValue('Next month');
  });
});

describe('Follow up window (V106 FR-106-14)', () => {
  it('shows a refusal inside and stays open', async () => {
    const server = serve({});
    const onClose = vi.fn();
    renderPage(<FollowUpDialog token="token" of={{ messageId: 1, who: 'Dara', about: 'No budget', subject: 'Following up', messageBody: 'Dear Dara' }}
      onClose={onClose} onOpenMessage={vi.fn()} onChanged={vi.fn()} />);
    server.refuse('The message could not be saved.');
    await userEvent.click(screen.getByRole('button', { name: 'Save as draft' }));
    await expectErrorInDialog('The message could not be saved.');
    expect(onClose).not.toHaveBeenCalled();
  });
});
