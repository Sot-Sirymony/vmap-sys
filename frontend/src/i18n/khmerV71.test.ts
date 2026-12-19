import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STUCK_ACTIONS } from '../utils/terms';
import { km } from './km';

/**
 * V71 (FR-71-22, NFR-71-07): every piece of interface text in the components
 * V71 added or changed has a Khmer entry, so no screen falls back to English
 * in the middle of a Khmer page. Add a file here when a later change touches it.
 */
const CHANGED = [
  'components/common/DraftRestoreBar.tsx',
  'components/common/Modal.tsx',
  'components/common/SaveState.tsx',
  'components/growth/DailyLogTodayCard.tsx',
  'components/today/CatchUpDialog.tsx',
  'components/today/CloseDayDialog.tsx',
  'components/today/CustomiseTodayDialog.tsx',
  'components/today/FocusFullChoice.tsx',
  'components/today/NoticesBlock.tsx',
  'components/today/PutFirstTaskButton.tsx',
  'components/today/TodayRow.tsx',
  'components/plan-builder/PlanAdded.tsx',
  'pages/TodayPage.tsx',
];

/** The first argument of tr('…') and t('…') when it is written out in the file. */
export function interfaceText(source: string): string[] {
  const found = new Set<string>();
  const pattern = /\bt(?:r)?\(\s*(['"])((?:\\.|(?!\1).)*)\1/g;
  const unescape = (text: string) => text.replace(/\\'/g, "'").replace(/\\"/g, '"');
  for (const match of source.matchAll(pattern)) found.add(unescape(match[2]));
  // tr(count === 1 ? 'one …' : '{count} …', …): both texts.
  const choice = /\bt(?:r)?\([^'"()]*\?\s*(['"])((?:\\.|(?!\1).)*)\1\s*:\s*(['"])((?:\\.|(?!\3).)*)\3/g;
  for (const match of source.matchAll(choice)) {
    found.add(unescape(match[2]));
    found.add(unescape(match[4]));
  }
  return [...found];
}

/** Labels kept in lists and passed to tr() by name. */
const LISTED = ['Daily Log', ...Object.values(STUCK_ACTIONS)];

describe('V71 Khmer entries (FR-71-22)', () => {
  it('reads the text out of tr() and t() calls', () => {
    expect(interfaceText(`tr('Catch up'); t("It's {n}", { n }); tr(label)`)).toEqual(['Catch up', "It's {n}"]);
    expect(interfaceText(`tr(n === 1 ? 'One item' : '{n} items', { n })`)).toEqual(['One item', '{n} items']);
  });

  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const missing = interfaceText(source).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });

  it('has a Khmer entry for the listed labels', () => {
    expect(LISTED.filter((text) => !(text in km))).toEqual([]);
  });
});
