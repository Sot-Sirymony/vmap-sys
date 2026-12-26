import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderPage } from '../../test/render';
import { StatusMenuButton } from './StatusMenuButton';

/** V100 (FR-100-18, FR-100-19, NFR-100-04). */
describe('StatusMenuButton', () => {
  it('opens the choices in the order of the phone, and changes the status with the keyboard', async () => {
    const onStatus = vi.fn();
    renderPage(<StatusMenuButton status="NOT_STARTED" title="Call the bank" onStatus={onStatus} />);
    const button = screen.getByRole('button', { name: 'Status of Call the bank: Not started. Change it' });
    button.focus();
    await userEvent.keyboard('{Enter}');
    const items = within(screen.getByRole('menu')).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Not started(now)', 'In progress', 'Waiting', 'Blocked', 'Completed', 'Paused']);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onStatus).toHaveBeenCalledWith('IN_PROGRESS');
    await waitFor(() => expect(button).toHaveFocus());
  });

  it('the present status changes nothing', async () => {
    const onStatus = vi.fn();
    renderPage(<StatusMenuButton status="WAITING" title="Call" onStatus={onStatus} />);
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('menuitem', { name: /Waiting/ }));
    expect(onStatus).not.toHaveBeenCalled();
  });

  it('for a task Blocked asks for the reason, and stays open with why when it is refused', async () => {
    const onStatus = vi.fn();
    const onBlock = vi.fn().mockRejectedValueOnce(new Error('Not allowed')).mockResolvedValue(undefined);
    renderPage(<StatusMenuButton status="WAITING" title="Call" onStatus={onStatus} onBlock={onBlock} />);
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Blocked' }));
    const dialog = await screen.findByRole('dialog', { name: 'What is blocking this task?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark blocked' }));
    expect(onBlock).not.toHaveBeenCalled();
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Blocker reason' }), 'No signature');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark blocked' }));
    expect(await within(dialog).findByText(/Not allowed/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mark blocked' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(onBlock).toHaveBeenCalledWith('No signature');
    expect(onStatus).not.toHaveBeenCalled();
  });
});
