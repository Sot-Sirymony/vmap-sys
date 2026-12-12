import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as contactLogApi from '../../api/contactLogApi';
import { aGoal, aPartner, aStep } from '../../test/builders';
import { renderPage } from '../../test/render';
import { ContactLogCard } from './ContactLogCard';

vi.mock('../../api/contactLogApi');

/** BRD 44 (FR-20 to FR-23, AC-04) — logging a contact with a partner. */
describe('ContactLogCard', () => {
  const partner = aPartner({ id: 9, name: 'Dr Lina', status: 'TO_CONTACT', lastContactOn: null });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue([]);
    vi.mocked(contactLogApi.createContactLog).mockResolvedValue({
      id: 1, partnerId: 9, channel: 'CALL', occurredOn: '2026-12-12', summary: 'Talked', createdAt: '2026-12-12T08:00:00Z',
      points: [{ id: 1, text: 'Send the draft', taskId: 70, taskTitle: 'Send the draft', taskStatus: 'NOT_STARTED' }],
    });
  });

  const open = (route = '/partners/9') => renderPage(
    <ContactLogCard token="token" partner={partner} goals={[aGoal({ id: 4, title: 'Concept note' })]}
      steps={[aStep({ id: 7, goalId: 4, title: 'Search literature' })]} defaultStepId={7} owner="Sok" onChanged={vi.fn()} />,
    { route },
  );

  it('logs a call whose ticked points become tasks, and can move the partner to Contacted', async () => {
    const user = userEvent.setup();
    open();
    await user.click(await screen.findByRole('button', { name: 'Log contact' }));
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
    // V48 (FR-48-14): the note says the partner moved too.
    expect(await screen.findByText('Contact logged; 1 task(s) added. Dr Lina is now Contacted.')).toBeInTheDocument();
  });

  it('opens itself from ?log=1 and shows the timeline newest first', async () => {
    vi.mocked(contactLogApi.listContactLogs).mockResolvedValue([
      { id: 2, partnerId: 9, channel: 'MEETING', occurredOn: '2026-12-10', summary: 'Second', createdAt: '', points: [] },
      { id: 1, partnerId: 9, channel: 'CALL', occurredOn: '2026-12-01', summary: 'First', createdAt: '',
        points: [{ id: 5, text: 'Share the survey', taskId: 71, taskTitle: 'Share the survey', taskStatus: 'COMPLETED' }] },
    ]);
    open('/partners/9?log=1');
    expect(await screen.findByRole('dialog', { name: 'Log contact with Dr Lina' })).toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Share the survey', hidden: true })).toHaveAttribute('href', '/tasks/71');
  });
});
