import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V101 (BRD V101.0.0, NFR-101-06): every text of the changed screens has a Khmer entry. */
const CHANGED = [
  'components/layout/PageNavigation.tsx',
  'components/daily-log/CaptureStep.tsx',
  'components/daily-log/DailyStep.tsx',
  'components/daily-log/DailySteps.tsx',
  'components/daily-log/ExecuteStep.tsx',
  'components/daily-log/PlanStep.tsx',
  'components/daily-log/ReadStep.tsx',
  'components/daily-log/ReflectStep.tsx',
  'pages/DailyLogPage.tsx',
  'components/vision-map/tree/PageTools.tsx',
  'components/vision-map/tree/TreeToolbar.tsx',
  'components/vision-map/VisionMapTabs.tsx',
  'components/vision-map/VisionMapTree.tsx',
  'pages/DreamDetailPage.tsx',
];

describe('V101 Khmer entries (NFR-101-06)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V101 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V101 ')[1].split('\n  // V')[0];
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v101.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(10);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
