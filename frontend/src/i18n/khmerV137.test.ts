import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V137 (NFR-137-07): the Proverbs language choice has a Khmer entry for every string (drafts, with a review file). */
const CHANGED = [
  'components/daily-log/ReadStep.tsx', 'components/daily-log/CaptureStep.tsx', 'components/daily-log/ChapterVerses.tsx',
  'components/daily-log/ProverbsLanguageSwitch.tsx',
];

describe('V137 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const missing = interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8')).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
