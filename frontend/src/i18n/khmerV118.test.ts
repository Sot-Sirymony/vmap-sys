import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V118 (NFR-118-03): every screen V118 changed has a Khmer entry for every string. */
const CHANGED = [
  'api/apiClient.ts',
  'api/noAnswer.ts',
  'components/common/ConfirmDialog.tsx',
  'components/common/CrudModalForm.tsx',
  'components/common/ReminderSettingsCard.tsx',
  'components/common/SaveState.tsx',
  'components/common/StillSaving.tsx',
  'components/layout/SaveNews.tsx',
  'components/reminders/lastReminder.ts',
  'components/reminders/ReminderDevicesList.tsx',
  'components/today/AddToTodayDialog.tsx',
  'hooks/useReachBanner.ts',
  'pages/GrowthMetricsPage.tsx',
  'pages/ReminderLinkPage.tsx',
  'pages/TodayPage.tsx',
];

/** Chosen from a list in the code, so they stand in no call to tr() or t(). */
const FROM_LISTS = [
  'VMS is not ready. Wait a minute and try again.',
  'The mail server did not take it.', 'This server has no mail server set up.', 'No device is turned on.',
  'A device no longer accepts notifications.', 'The device could not be reached.', 'There was nothing to say.',
  'Morning message', 'Evening message', 'Report reminder',
];

describe('V118 Khmer entries (NFR-118-03)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has a Khmer entry for the sentences in lists', () => {
    expect(FROM_LISTS.filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V118 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V118 ').slice(1).map((part) => part.split('\n  // V')[0]).join('\n');
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v118.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(20);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
