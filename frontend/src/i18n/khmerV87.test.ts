import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEVICE_TEST, EMAIL_TEST } from '../components/reminders/reminderTexts';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V87 (BRD V87.0.0, NFR-87-09): every string of the reminder screens, and the server's messages about them, in Khmer. */
const CHANGED = [
  'components/common/ReminderSettingsCard.tsx',
  'components/reminders/ReminderDevicesList.tsx',
  'components/reminders/ReminderExampleDialog.tsx',
  'pages/GrowthMetricsPage.tsx',
  'pages/ReminderLinkPage.tsx',
  'pages/TodayPage.tsx',
];

const SERVER = [
  'Too many tries. Wait a minute and open the link again.',
  'Notifications are not set up on this server yet.',
  "This browser's notification address was not accepted.",
  'You can have up to 10 devices. Remove one first.',
  'That device is not in your list.',
  'No email server is set up yet, so a test email cannot be sent.',
  'A complex step must have at least one task before it can be completed.',
];

const LISTED = ['{device}, added {date} (this device)', '{device}, added {date}', 'Unable to open this link.', 'Unable to save this.', 'Unable to load the example.'];

describe('V87 Khmer entries (NFR-87-09)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the test results, the labels passed by name and the server messages', () => {
    const texts = [...Object.values(EMAIL_TEST), ...Object.values(DEVICE_TEST), ...LISTED, ...SERVER].filter(Boolean);
    expect(texts.filter((text) => !(text in km))).toEqual([]);
  });
});
