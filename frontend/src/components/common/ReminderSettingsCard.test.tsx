import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getReminderSettings, sendTestReminder, updateReminderSettings } from '../../api/accountApi';
import { getReminderDevices, getReminderExample, type ReminderDevices } from '../../api/reminderDeviceApi';
import { renderPage } from '../../test/render';
import type { ReminderSettings } from '../../types/vision';
import { deviceState, removeDevice, thisDeviceId, turnOnThisDevice, type DeviceState } from '../../utils/deviceNotifications';
import { ReminderSettingsCard } from './ReminderSettingsCard';

vi.mock('../../api/accountApi');
vi.mock('../../api/reminderDeviceApi');
vi.mock('../../utils/deviceNotifications');

const SETTINGS: ReminderSettings = {
  enabled: true, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, emailConfigured: true, sendHour: 8, reminderEmail: null, sendsTo: 'me@example.com', place: 'EMAIL', showTitles: false,
};
const NONE: ReminderDevices = { available: true, publicKey: 'BP-_', place: 'EMAIL', nowhere: false, devices: [] };
const ONE: ReminderDevices = { ...NONE, place: 'BOTH', devices: [{ id: 8, label: 'Chrome on Android', addedAt: '2026-12-23T08:00:00Z' }] };

function open(state: DeviceState = 'off', devices = NONE, settings = SETTINGS) {
  vi.mocked(getReminderSettings).mockResolvedValue(settings);
  vi.mocked(getReminderDevices).mockResolvedValue(devices);
  vi.mocked(deviceState).mockReturnValue(state);
  return renderPage(<ReminderSettingsCard token="token" />);
}

describe('Reminders card (V87, FR-87-17 to FR-87-30)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('has three groups, and turning on this device adds it to where reminders go', async () => {
    vi.mocked(turnOnThisDevice).mockResolvedValue(ONE);
    open();
    for (const name of ['What', 'When', 'Where']) expect(await screen.findByRole('region', { name })).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Show task names' })).not.toBeInTheDocument();
    vi.mocked(thisDeviceId).mockReturnValue(8);
    await userEvent.click(await screen.findByRole('button', { name: 'Turn on notifications' }));
    expect(turnOnThisDevice).toHaveBeenCalledWith('token', 1, 'BP-_');
    expect(await screen.findByText(/^Chrome on Android, added [A-Z][a-z]{2} \d+(, 2026)? \(this device\)$/)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Send my reminders to' })).toHaveValue('BOTH');
    expect(screen.getByRole('switch', { name: 'Show task names' })).not.toBeChecked();
  });

  it('says so when the browser does not allow it', async () => {
    vi.mocked(turnOnThisDevice).mockResolvedValue(null);
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'Turn on notifications' }));
    expect(await screen.findByText('Your browser did not allow notifications, so they stay off.')).toBeInTheDocument();
    vi.mocked(turnOnThisDevice).mockRejectedValue(new Error('You can have up to 10 devices. Remove one first.'));
    await userEvent.click(screen.getByRole('button', { name: 'Turn on notifications' }));
    expect(await screen.findByText('You can have up to 10 devices. Remove one first.')).toBeInTheDocument();
  });

  it.each([
    ['blocked', /Your browser blocks notifications from this site/],
    ['unsupported', /This browser cannot show notifications/],
    ['add-to-home', /add Vision Map to your Home Screen first/],
    ['on', 'On. Reminders show on this device.'],
  ] as const)('explains what to do when the device is %s', async (state, text) => {
    open(state, state === 'on' ? ONE : NONE);
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Turn on notifications' })).not.toBeInTheDocument();
    if (state === 'add-to-home') expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('removes a device and saves the place and the names choice', async () => {
    vi.mocked(removeDevice).mockResolvedValue({ ...NONE, place: 'BOTH' });
    vi.mocked(updateReminderSettings).mockResolvedValue({ ...SETTINGS, place: 'DEVICE', showTitles: true });
    open('on', ONE, { ...SETTINGS, place: 'BOTH' });
    await userEvent.click(await screen.findByRole('switch', { name: 'Show task names' }));
    await waitFor(() => expect(updateReminderSettings).toHaveBeenLastCalledWith('token', true, expect.any(String), '', { showTitles: true }, expect.anything()));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Send my reminders to' }), 'DEVICE');
    await waitFor(() => expect(updateReminderSettings).toHaveBeenLastCalledWith('token', true, expect.any(String), '', { place: 'DEVICE' }, expect.anything()));
    expect(screen.queryByLabelText('Send reminders to')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Chrome on Android' }));
    expect(removeDevice).toHaveBeenCalledWith('token', 8);
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Your devices' })).not.toBeInTheDocument());
  });

  it('says for each place how the test went (FR-87-24)', async () => {
    const both = { ...SETTINGS, place: 'BOTH' as const };
    vi.mocked(sendTestReminder).mockResolvedValue({ ...both, test: { email: 'SENT', device: 'FAILED' } });
    open('on', ONE, both);
    await userEvent.click(await screen.findByRole('button', { name: 'Send a test' }));
    expect(await screen.findByText('Email: sent to me@example.com. Check your inbox and spam folder.')).toBeInTheDocument();
    expect(screen.getByText('Device: not sent. Try again in a minute.')).toBeInTheDocument();
    vi.mocked(sendTestReminder).mockRejectedValue(new Error('No email server is set up yet, so a test email cannot be sent.'));
    await userEvent.click(screen.getByRole('button', { name: 'Send a test' }));
    expect(await screen.findByText('No email server is set up yet, so a test email cannot be sent.')).toBeInTheDocument();
  });

  it('shows tomorrow\'s message as an example, and says when nothing would be sent (FR-87-31)', async () => {
    vi.mocked(getReminderExample).mockResolvedValue({
      nothing: false, language: 'en', subject: 'Today: 1 due', greeting: 'Hello Me,', lead: '1 task is due today: Draft the title.', main: 'Open today',
      sections: [{ heading: 'Due today or late', lines: [{ text: 'Draft the title (due today)', buttons: ['Done', 'Move to tomorrow', 'Open'] }] },
        { heading: null, lines: [{ text: 'A last line', buttons: [] }] }],
    });
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'See an example' }));
    const dialog = await screen.findByRole('dialog', { name: "Tomorrow's morning message" });
    expect(await within(dialog).findByText('Draft the title (due today)')).toBeInTheDocument();
    expect(within(dialog).getByText('Done · Move to tomorrow · Open')).toBeInTheDocument();
    expect(within(dialog).getAllByRole('button')).toHaveLength(1);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    vi.mocked(getReminderExample).mockResolvedValue({ nothing: true, language: 'en', sections: [] });
    await userEvent.click(screen.getByRole('button', { name: 'See an example' }));
    expect(await screen.findByText(/Nothing would be sent tomorrow morning/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    vi.mocked(getReminderExample).mockRejectedValue(new Error('Unable to reach the server.'));
    await userEvent.click(screen.getByRole('button', { name: 'See an example' }));
    expect(await screen.findByText('Unable to reach the server.')).toBeInTheDocument();
  });

  it('hides the device part when the server has no keys, and works when devices cannot be loaded (AC-87-16)', async () => {
    const { unmount } = open('off', { ...NONE, available: false, publicKey: '' }, { ...SETTINGS, emailConfigured: false });
    expect(await screen.findByText(/no reminder emails can be sent yet/)).toBeInTheDocument();
    expect(screen.queryByText('Notifications on this device')).not.toBeInTheDocument();
    unmount();
    open();
    vi.mocked(getReminderDevices).mockRejectedValue(new Error('offline'));
    expect(await screen.findByLabelText('Send reminders to')).toBeInTheDocument();
  });
});
