import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as contactLogApi from '../../api/contactLogApi';
import { aGoal, aPartner, aStep } from '../../test/builders';
import { renderPage } from '../../test/render';
import { LogContactDialog } from './ContactLogCard';

vi.mock('../../api/contactLogApi');

/** BRD 44 (FR-20 to FR-23, AC-04) — logging a contact with a partner. */
describe('LogContactDialog', () => {
  const partner = aPartner({ id: 9, name: 'Dr Lina', status: 'TO_CONTACT', lastContactOn: null });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(contactLogApi.createContactLog).mockResolvedValue({
      id: 1, partnerId: 9, channel: 'CALL', occurredOn: '2026-12-12', summary: 'Talked', createdAt: '2026-12-12T08:00:00Z',
      points: [{ id: 1, text: 'Send the draft', taskId: 70, taskTitle: 'Send the draft', taskStatus: 'NOT_STARTED' }],
    });
  });

  const onSaved = vi.fn();

  it('logs a call whose ticked points become tasks, and can move the partner to Contacted', async () => {
    const user = userEvent.setup();
    renderPage(
      <LogContactDialog token="token" partner={partner} goals={[aGoal({ id: 4, title: 'Concept note' })]}
        steps={[aStep({ id: 7, goalId: 4, title: 'Search literature' })]} defaultStepId={7} owner="Sok" onClose={vi.fn()} onSaved={onSaved} />,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Log contact with Dr Lina' });
    await user.type(within(dialog).getByRole('textbox', { name: 'Agreed point 1' }), 'Send the draft');
    await user.click(within(dialog).getByRole('button', { name: 'Add a point' }));
    await user.type(within(dialog).getByRole('textbox', { name: 'Agreed point 2' }), 'Think about authorship');
    const ticks = within(dialog).getAllByRole('checkbox', { name: 'Make a task' });
    await user.click(ticks[1]);
    expect(within(dialog).getByRole('checkbox', { name: 'Move Dr Lina to Contacted' })).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'Save contact' }));
    await waitFor(() => expect(contactLogApi.createContactLog).toHaveBeenCalledWith('token', expect.objectContaining({
      partnerId: 9, channel: 'CALL', stepId: 7, owner: 'Sok', moveToContacted: true,
      points: [{ text: 'Send the draft', dueDate: null, makeTask: true }, { text: 'Think about authorship', dueDate: null, makeTask: false }],
    })));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), true));
  });

  it('keeps a cleared point date empty when the point is typed on (V129)', async () => {
    const user = userEvent.setup();
    renderPage(
      <LogContactDialog token="token" partner={partner} goals={[]} steps={[]} defaultStepId={null} owner="Sok" onClose={vi.fn()} onSaved={onSaved} />,
    );
    const dialog = await screen.findByRole('dialog', { name: 'Log contact with Dr Lina' });
    const date = within(dialog).getByLabelText('Due date for point 1', { selector: 'input' });
    fireEvent.change(date, { target: { value: '2027-02-01' } });
    await user.click(within(dialog).getByRole('button', { name: 'Clear Due date for point 1' }));
    await user.type(within(dialog).getByRole('textbox', { name: 'Agreed point 1' }), 'Send it by 2027-03-01');
    expect(date).toHaveValue('');
  });
});
