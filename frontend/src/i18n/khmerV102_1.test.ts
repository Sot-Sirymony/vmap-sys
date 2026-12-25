import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V102.1 (BRD V102.1.0, NFR-102.1-06): every new text has a Khmer entry, as a draft for the reviewer. */
const CHANGED = [
  'components/common/VisibilityControl.tsx',
  'components/common/ShowHiddenToggle.tsx',
  'components/common/HiddenBanner.tsx',
  'utils/visibility.ts',
];

/** Chosen by a count or a kind, so not written inside tr(). */
const LISTED = [
  'vision area', 'dream', 'goal', 'step', 'task', 'Hidden: 1 {kind}.', 'Shown: 1 {kind}.',
  '{items} under it is hidden too.', '{items} under it are hidden too.',
  '{items} under it is shown again.', '{items} under it are shown again.',
];

describe('V102.1 Khmer entries (NFR-102.1-06)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the texts chosen by a count or a kind', () => {
    expect(LISTED.filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V102.1 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V102.1 ')[1].split('\n  // V')[0];
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v102.1.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(10);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
