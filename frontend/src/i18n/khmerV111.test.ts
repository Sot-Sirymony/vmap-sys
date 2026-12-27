import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V111 (BRD V111, DL-111-5): every screen V111 changed has a Khmer entry for every string. */
const CHANGED = [
  'components/common/DraftRestoreBar.tsx',
  'components/common/TimeZonePicker.tsx',
  'components/plan-builder/PlansInProgress.tsx',
  'components/tasks/AddToWeekDialog.tsx',
  'components/tasks/WeekPlanView.tsx',
  'components/today/CloseDayDialog.tsx',
  'components/today/DayLoad.tsx',
  'components/today/DayPanel.tsx',
  'components/today/PlanMyDayDialog.tsx',
  'components/today/TimeZoneNotice.tsx',
  'components/today/TodayRow.tsx',
  'components/today/WeekStrip.tsx',
  'components/today/todayModel.ts',
  'components/today/useTodayDay.ts',
  'hooks/usePersonZone.ts',
  'hooks/usePlanWeek.ts',
  'pages/BuildMyPlanPage.tsx',
  'pages/DreamCoachStartPage.tsx',
  'pages/TodayPage.tsx',
];

describe('V111 Khmer entries (DL-111-5)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V111 draft for the Khmer reviewer, with the same placeholders', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V111 ')[1].split('\n  // V')[0];
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v111.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1]);
    expect(keys.length).toBeGreaterThan(20);
    expect(keys.filter((key) => !csv.includes(`"${key}"`))).toEqual([]);
    const holders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort((a, b) => a.localeCompare(b)).join();
    expect(keys.filter((key) => holders(key) !== holders(km[key]))).toEqual([]);
  });
});
