import { render as renderPlain, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteAccount, exportAccountFile, getReminderSettings, sendTestReminder, updateReminderSettings } from '../api/accountApi';
import { getSignInMethods } from '../api/oauthApi';
import { AccountSettingsPage } from './AccountSettingsPage';

const logout = vi.fn();
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', logout }) }));
vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn().mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 20, messagesLeftToday: 20 }), setAiConsent: vi.fn() }));
vi.mock('../api/accountApi', () => ({
  deleteAccount: vi.fn(),
  exportAccountData: vi.fn(),
  exportAccountFile: vi.fn(),
  getReminderSettings: vi.fn(),
  updateReminderSettings: vi.fn(),
  sendTestReminder: vi.fn(),
}));

vi.mock('../api/oauthApi', () => ({ getSignInMethods: vi.fn() }));

const LOGIN = 'me@example.com';

/** V105: one topic is open at a time, named by the address. */
const render = (page: ReactElement, topic = 'reminders') =>
  renderPlain(<MemoryRouter initialEntries={[`/settings/account#${topic}`]}>{page}</MemoryRouter>);

describe('AccountSettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getSignInMethods).mockResolvedValue({ passwordSet: true, linkedAccounts: [] });
    vi.mocked(getReminderSettings).mockResolvedValue({ enabled: false, timeZone: null, emailConfigured: false, sendHour: 8, reminderEmail: null, sendsTo: LOGIN });
  });

  it('says plainly when no mail server can send reminders', async () => {
    render(<AccountSettingsPage />);
    expect(await screen.findByText(/no reminder emails can be sent yet/)).toBeInTheDocument();
  });

  it('saves reminders with the browser time zone', async () => {
    vi.mocked(updateReminderSettings).mockResolvedValue({ enabled: true, timeZone: 'UTC', emailConfigured: true, sendHour: 8, reminderEmail: null, sendsTo: LOGIN });
    render(<AccountSettingsPage />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Morning: due work, your focus and reviews' }));

    await waitFor(() => expect(updateReminderSettings).toHaveBeenCalledWith('token', true, expect.any(String), '', undefined, { account: undefined, confirm: undefined }));
  });

  it('saves a weekly report reminder on a chosen weekday, then a monthly one (V19 RM-FR-49)', async () => {
    const base = { enabled: false, timeZone: 'UTC', emailConfigured: true, sendHour: 8, reminderEmail: null, sendsTo: LOGIN };
    vi.mocked(getReminderSettings).mockResolvedValue({ ...base, reportReminder: 'NONE', reportReminderDay: null });
    vi.mocked(updateReminderSettings)
      .mockResolvedValueOnce({ ...base, reportReminder: 'WEEKLY', reportReminderDay: 5 })
      .mockResolvedValueOnce({ ...base, reportReminder: 'WEEKLY', reportReminderDay: 1 })
      .mockResolvedValueOnce({ ...base, reportReminder: 'MONTHLY', reportReminderDay: null });
    render(<AccountSettingsPage />);

    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Remind me to prepare a report' }), 'WEEKLY');
    await waitFor(() => expect(updateReminderSettings).toHaveBeenCalledWith('token', false, expect.any(String), '',
      { reportReminder: 'WEEKLY', reportReminderDay: 5 }, { account: undefined, confirm: undefined }));
    expect(await screen.findByText('Report reminder saved.')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Weekday' }), 'Monday');
    await waitFor(() => expect(updateReminderSettings).toHaveBeenLastCalledWith('token', false, expect.any(String), '',
      { reportReminder: 'WEEKLY', reportReminderDay: 1 }, { account: undefined, confirm: undefined }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Remind me to prepare a report' }), 'MONTHLY');
    await waitFor(() => expect(updateReminderSettings).toHaveBeenLastCalledWith('token', false, expect.any(String), '',
      { reportReminder: 'MONTHLY', reportReminderDay: null }, { account: undefined, confirm: undefined }));
    expect(screen.queryByRole('combobox', { name: 'Weekday' })).not.toBeInTheDocument();
  });

  it('switches the weekly Streamline suggestion off (D-32-11)', async () => {
    const base = { enabled: true, timeZone: 'UTC', emailConfigured: true, sendHour: 8, reminderEmail: null, sendsTo: LOGIN };
    vi.mocked(getReminderSettings).mockResolvedValue({ ...base, streamlineNudges: true });
    vi.mocked(updateReminderSettings).mockResolvedValue({ ...base, streamlineNudges: false });
    render(<AccountSettingsPage />);

    const toggle = await screen.findByRole('switch', { name: 'A weekly Streamline suggestion in the morning message and on the Dashboard' });
    expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    await waitFor(() => expect(updateReminderSettings).toHaveBeenCalledWith('token', true, expect.any(String), '',
      { streamlineNudges: false }, { account: undefined, confirm: undefined }));
    expect(await screen.findByText('Streamline suggestion setting saved.')).toBeInTheDocument();
  });

  it('saves a separate reminder address, then sends a test email to it', async () => {
    vi.mocked(getReminderSettings).mockResolvedValue({ enabled: true, timeZone: 'UTC', emailConfigured: true, sendHour: 8, reminderEmail: null, sendsTo: LOGIN });
    const chosen = { enabled: true, timeZone: 'UTC', emailConfigured: true, sendHour: 8, reminderEmail: 'inbox@example.org', sendsTo: 'inbox@example.org' };
    vi.mocked(updateReminderSettings).mockResolvedValue(chosen);
    vi.mocked(sendTestReminder).mockResolvedValue({ ...chosen, test: { email: 'SENT', device: null } });
    render(<AccountSettingsPage />);

    expect(await screen.findByText(`Leave blank to use your login email. Reminders now go to ${LOGIN}.`)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Send reminders to'), ' inbox@example.org ');
    expect(screen.getByRole('button', { name: 'Send a test' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Save email' }));
    await waitFor(() => expect(updateReminderSettings).toHaveBeenCalledWith('token', true, expect.any(String), 'inbox@example.org', undefined, { account: undefined, confirm: undefined }));
    expect(await screen.findByText('Reminder email saved.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Send a test' }));
    expect(await screen.findByText('Email: sent to inbox@example.org. Check your inbox and spam folder.')).toBeInTheDocument();
  });

  it('keeps the test button off when no mail server is set up', async () => {
    render(<AccountSettingsPage />);
    expect(await screen.findByRole('button', { name: 'Send a test' })).toBeDisabled();
  });

  it('shows the ways to sign in under Sign-in and leads to Security (FR-105-27)', async () => {
    vi.mocked(getSignInMethods).mockResolvedValue({
      passwordSet: false,
      linkedAccounts: [{ provider: 'GOOGLE', email: 'pat@gmail.com', linkedAt: '2026-11-21T10:00:00Z' }],
    });
    render(<AccountSettingsPage />, 'signin');
    expect(await screen.findByText('Google: connected as pat@gmail.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open Security' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Type DELETE to confirm')).not.toBeInTheDocument();
  });

  it('deletes an account created with Google with the word and the email code only (V14 GA-FR-32)', async () => {
    vi.mocked(getSignInMethods).mockResolvedValue({
      passwordSet: false,
      linkedAccounts: [{ provider: 'GOOGLE', email: 'pat@gmail.com', linkedAt: '2026-11-21T10:00:00Z' }],
    });
    vi.mocked(deleteAccount).mockResolvedValue(undefined);
    render(<AccountSettingsPage />, 'delete');

    expect(await screen.findByText(/You signed up with Google, so no password is needed/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Your password')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Type DELETE to confirm'), 'DELETE');
    await userEvent.click(screen.getByRole('button', { name: 'Permanently delete my account' }));

    await waitFor(() => expect(deleteAccount).toHaveBeenCalledWith('token', '', undefined));
    expect(logout).toHaveBeenCalled();
  });

  it('keeps delete disabled until the password and the word are both given, then signs out', async () => {
    vi.mocked(deleteAccount).mockResolvedValue(undefined);
    render(<AccountSettingsPage />, 'delete');
    const button = screen.getByRole('button', { name: 'Permanently delete my account' });
    expect(button).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Your password'), 'secret');
    await userEvent.type(screen.getByLabelText('Type DELETE to confirm'), 'remove');
    expect(button).toBeDisabled();
    expect(screen.getByText('Type DELETE to enable the button.')).toBeInTheDocument();
    // V20 SV-FR-35: any case, with spaces around it.
    await userEvent.clear(screen.getByLabelText('Type DELETE to confirm'));
    await userEvent.type(screen.getByLabelText('Type DELETE to confirm'), ' Delete ');
    expect(screen.queryByText('Type DELETE to enable the button.')).not.toBeInTheDocument();
    await userEvent.click(button);

    await waitFor(() => expect(deleteAccount).toHaveBeenCalledWith('token', 'secret', undefined));
    await waitFor(() => expect(logout).toHaveBeenCalled());
  });

  it('stays signed in and shows the reason when deletion is refused', async () => {
    vi.mocked(deleteAccount).mockRejectedValue(new Error('That password is not correct.'));
    render(<AccountSettingsPage />, 'delete');

    await userEvent.type(screen.getByLabelText('Your password'), 'wrong');
    await userEvent.type(screen.getByLabelText('Type DELETE to confirm'), 'DELETE');
    await userEvent.click(screen.getByRole('button', { name: 'Permanently delete my account' }));

    expect(await screen.findByText('That password is not correct.')).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('downloads every record as CSV files or a PDF, and says why when it cannot (V66 GS-FR-33)', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:export');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.mocked(exportAccountFile).mockResolvedValueOnce(new Blob(['zip'])).mockRejectedValueOnce(new Error('Export failed.'));
    render(<AccountSettingsPage />, 'data');

    await userEvent.click(await screen.findByRole('button', { name: 'As CSV files (zip)' }));
    await waitFor(() => expect(exportAccountFile).toHaveBeenCalledWith('token', 'csv', undefined));
    await waitFor(() => expect(click).toHaveBeenCalled());

    await userEvent.click(screen.getByRole('button', { name: 'As a PDF' }));
    expect(await screen.findByText('Export failed.')).toBeInTheDocument();
    expect(exportAccountFile).toHaveBeenLastCalledWith('token', 'pdf', undefined);
    click.mockRestore();
  });

  it('switches on the morning growth reminder (V66 GS-FR-34)', async () => {
    const base = { enabled: true, timeZone: 'UTC', emailConfigured: true, sendHour: 8, reminderEmail: null, sendsTo: LOGIN };
    vi.mocked(getReminderSettings).mockResolvedValue({ ...base, morning: false, evening: false, weeklyReview: false, eveningHour: 19 });
    vi.mocked(updateReminderSettings).mockResolvedValue({ ...base, morning: true, evening: false, weeklyReview: false, eveningHour: 19 });
    render(<AccountSettingsPage />);

    expect(await screen.findByText('Times are in your time zone: UTC.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'When' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('switch', { name: 'Morning: read, capture and plan in the Daily Log' }));

    await waitFor(() => expect(updateReminderSettings).toHaveBeenCalledWith('token', true, expect.any(String), '', { morning: true },
      { account: undefined, confirm: undefined }));
    expect(screen.getByRole('switch', { name: 'Evening: reflect on the day' })).not.toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Evening time' })).toHaveValue('19');

    // V67 (GW-FR-13) and V87 (FR-87-30): the hours are together under When, 00:00 to 23:00.
    const hour = await screen.findByRole('combobox', { name: 'Morning time' });
    expect(hour).toHaveValue('8');
    expect(within(hour).getAllByRole('option')).toHaveLength(24);
    await userEvent.selectOptions(hour, '06:00');
    await waitFor(() => expect(updateReminderSettings).toHaveBeenLastCalledWith('token', true, expect.any(String), '', { morningHour: 6 },
      { account: undefined, confirm: undefined }));
  });
});
