import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V95 (BRD V95.0.0, FR-95-32, NFR-95-07): the Vision Areas page has a Khmer entry for every string. */
const CHANGED = [
  'pages/VisionAreasPage.tsx',
  'components/vision-areas/areaColumns.tsx',
  'components/vision-areas/AreaNumberParts.tsx',
  'components/vision-areas/VisionAreaBoardCard.tsx',
  'components/vision-areas/VisionAreaPhoneCard.tsx',
];

/** Passed to the summary chips and to tr() by name, or chosen by a count over several lines. */
const LISTED = [
  'vision area', 'vision areas', 'with overdue dreams', 'without dreams', 'active', 'completed',
  '1 area has the status Archived but is not fully archived. Turn on "Show archived" to see it here.',
  '{count} areas have the status Archived but are not fully archived. Turn on "Show archived" to see them here.',
];

describe('V95 Khmer entries (NFR-95-07)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the labels passed by name', () => {
    expect(LISTED.filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V95 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V95 ')[1].split('\n  // V')[0];
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v95.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1]);
    expect(keys.length).toBeGreaterThan(10);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
