import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V72.1 (BRD V72.1.0): full edit through Claude, start dates, archive choice and Undo. */
const CHANGED = [
  'components/common/ConnectedAppsCard.tsx',
  'components/record-detail/RecordDetail.tsx',
  'components/vision-map/DreamEditDialog.tsx',
  'hooks/useTimelineActions.tsx',
  'pages/ConnectClaudeHelpPage.tsx',
  'pages/ConnectPage.tsx',
  'pages/DreamsPage.tsx',
  'pages/GoalsPage.tsx',
  'pages/StepsPage.tsx',
];

/** The help page's prompts sit in a list and go through tr() one by one. */
function prompts(source: string): string[] {
  const list = /const PROMPTS = \[([\s\S]*?)\];/.exec(source)?.[1] ?? '';
  return [...list.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((match) => match[1].replace(/\\'/g, "'"));
}

describe('V72.1 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    const missing = [...interfaceText(source), ...prompts(source)].filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
