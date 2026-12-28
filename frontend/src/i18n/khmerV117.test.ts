import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACTION_WORDS, CREATE_WORDS, OTHER_PAGES, PAGE_WORDS, SETTING_WORDS } from '../config/searchWords';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V117 (NFR-117-05): every screen V117 changed has a Khmer entry for every string. */
const CHANGED = [
  'components/common/CommandPalette.tsx',
  'components/common/ShortcutHelp.tsx',
  'components/layout/CustomiseSidebarDialog.tsx',
  'components/layout/GlobalShortcuts.tsx',
  'components/layout/Header.tsx',
  'components/layout/Sidebar.tsx',
  'components/layout/nav-items.ts',
  'components/layout/pageLabel.ts',
  'components/today/StartOnToday.tsx',
  'pages/ModuleDetailPage.tsx',
  'pages/WhoCanHelpPage.tsx',
];

const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v117.csv'), 'utf8');

describe('V117 Khmer entries (NFR-117-05)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V117 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V117 ').slice(1).map((part) => part.split('\n  // V')[0]).join('\n');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(15);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });

  it('lists the Khmer words of Search for the reviewer', () => {
    const words = [PAGE_WORDS, OTHER_PAGES, CREATE_WORDS, ACTION_WORDS, SETTING_WORDS].flatMap((list) => Object.values(list)).map(({ kh }) => kh);
    expect(words.length).toBeGreaterThan(40);
    expect(words.filter((text) => !csv.includes(`"${text}"`))).toEqual([]);
  });
});
