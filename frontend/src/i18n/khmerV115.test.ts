import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V115 (NFR-115-07): every screen V115 changed has a Khmer entry for every string. */
const CHANGED = [
  'components/move/MoveToDialog.tsx',
  'components/move/moveMessage.ts',
  'components/move/useMoveMessage.ts',
  'components/progress/WorkedOut.tsx',
  'components/record-detail/InlineEditText.tsx',
  'components/record-detail/RecordDetail.tsx',
  'components/record-detail/RecordProgress.tsx',
  'components/record-detail/RecordWay.tsx',
  'components/support/SupportRecordView.tsx',
  'components/vision-map/ProgressCell.tsx',
  'components/vision-map/VisionMapTree.tsx',
  'components/vision-map/tree/useTreeMutations.ts',
  'pages/DreamDetailPage.tsx',
];

describe('V115 Khmer entries (NFR-115-07)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V115 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V115 ').slice(1).map((part) => part.split('\n  // V')[0]).join('\n');
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v115.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(20);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
