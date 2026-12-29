import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V136 (NFR-136-07): the Verse Library in Khmer has a Khmer entry for every string (drafts, with a review file). */
const CHANGED = ['pages/VersesPage.tsx', 'components/growth/VerseKhmerPanel.tsx', 'components/growth/ProverbPicker.tsx'];
/** Strings that are picked by name at run time. */
const BY_NAME = ['Verse text', 'In my own words', 'Why it matters to me', 'Simpler words', 'More formal', 'Another wording', 'Translate again',
  'Checking whether AI is available…', 'Translation help is switched off.', 'Allow AI in Account settings to translate.',
  "You have used today's AI requests. They come back tomorrow.", 'AI is not available now.', 'Verses in Khmer'];

describe('V136 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const missing = interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8')).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });

  it('has the strings picked by name', () => {
    expect(BY_NAME.filter((text) => !(text in km))).toEqual([]);
  });
});
