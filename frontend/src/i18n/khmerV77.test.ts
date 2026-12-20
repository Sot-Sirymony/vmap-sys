import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V77 (BRD V77.0.0, FR-77-29): every new sidebar, Customise, signal and tab word in Khmer. */
const CHANGED = [
  'components/layout/Sidebar.tsx',
  'components/layout/CustomiseSidebarDialog.tsx',
  'components/layout/nav-items.ts',
  'components/layout/BottomNav.tsx',
  'components/common/CommandPalette.tsx',
  'hooks/useNavAttention.ts',
  'pages/AppearanceSettingsPage.tsx',
];

describe('V77 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const labels = [...source.matchAll(/label: '((?:[^'\\]|\\.)*)'/g)].map((match) => match[1]);
    const missing = [...interfaceText(source), ...labels].filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
