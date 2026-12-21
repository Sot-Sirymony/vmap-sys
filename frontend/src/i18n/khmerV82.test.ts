import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASIS_HINTS, BASIS_LABELS, FIVE_QUESTIONS, LIMIT_SOURCE_LABELS, SIZE_LABELS } from '../components/streamline/groundLabels';
import { PART_TITLES } from '../components/streamline/StreamlineGround';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V82 (BRD V82.0.0, NFR-82-06): every string of Boil it down, the size check and the readers, and the new server messages, in Khmer. */
const CHANGED = [
  'components/streamline/StreamlineGround.tsx',
  'components/streamline/GroundBeliefs.tsx',
  'components/streamline/GroundSuggestions.tsx',
  'components/streamline/StreamlineOnePage.tsx',
  'components/streamline/StreamlineSizeWords.tsx',
  'components/streamline/StreamlineStart.tsx',
  'components/streamline/StreamlineStages.tsx',
  'components/streamline/StreamlineResultsCard.tsx',
  'components/streamline/StreamlineReportCard.tsx',
  'components/streamline/groundLabels.ts',
  'pages/StreamlineReviewPage.tsx',
];

/** Server messages from V82, shown through tr(). */
const SERVER = [
  'Finish Boil it down first, or skip it. The stages go in order.',
  'This review started before Boil it down, so it has no Boil it down stage.',
  'Boil it down is already finished.',
  'Boil it down is not open in this review.',
  'Small problem: went straight to Question.',
  'Say whether the usual cost is money or hours.',
  'Name the person who set this limit, or mark it as a role, not a person.',
  'Up to 30 beliefs. Remove one to add another.',
  'Up to 30 beliefs. Remove one to bring this one back.',
  'Up to 12 parts. Remove one to add another.',
  'Up to 12 parts. Remove one to bring this one back.',
  'Up to 5 new answers. Remove one to add another.',
  'Up to 5 new answers. Remove one to bring this one back.',
  'List every belief once to change their order.',
  'Bring this answer back before testing it.',
  'This answer already has a test.',
  "A test of a step's review goes on that step.",
  'Choose an open step of this goal for the test.',
  'Started in the last 30 days, nothing finished yet',
  'Tasks now take twice as long as before',
  '1 item is blocked',
];

describe('V82 Khmer entries (NFR-82-06)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const missing = interfaceText(source).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });

  it('has the labels, the five questions and the server messages', () => {
    const listed = [
      ...Object.values(BASIS_LABELS()), ...Object.values(BASIS_HINTS()), ...Object.values(LIMIT_SOURCE_LABELS()),
      ...Object.values(SIZE_LABELS()), ...FIVE_QUESTIONS(), ...PART_TITLES(), ...SERVER,
    ];
    expect(listed.filter((text) => !(text in km))).toEqual([]);
  });
});
