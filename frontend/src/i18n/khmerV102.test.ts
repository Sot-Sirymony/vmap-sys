import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V102 (BRD V102.0.0, NFR-102-07): every new text has a Khmer entry, as a draft for the reviewer. */
const CHANGED = [
  'utils/archiveTexts.ts',
  'utils/restoreTexts.ts',
  'utils/plural.ts',
  'context/ArchiveContext.tsx',
  'components/common/ArchivedBelowNotice.tsx',
  'components/common/MissingRecord.tsx',
  'components/dashboard/BlockedDialog.tsx',
  'components/dashboard/WhatIsThis.tsx',
  'components/dashboard/planSignals.ts',
  'components/dashboard/AttentionPanel.tsx',
  'components/dashboard/CurrentDream.tsx',
  'components/dashboard/DashboardTopics.tsx',
  'components/dashboard/InsightTabs.tsx',
  'components/dashboard/NeedsAttention.tsx',
  'components/dashboard/planFindings.ts',
  'components/dashboard/TopicFold.tsx',
  'pages/NotFoundPage.tsx',
];

/** Chosen by a count or a kind, so not written inside tr(). */
const LISTED = [
  'Only the vision area', 'Only the dream', 'Only the goal', 'Only the step', 'Only the task', 'Only the selected records',
  '1 vision area', '{count} vision areas', '1 dream', '{count} dreams', '1 goal', '{count} goals', '1 step', '{count} steps',
  '1 task', '{count} tasks', '1 partner', '{count} partners',
];

describe('V102 Khmer entries (NFR-102-07)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the labels passed by name', () => {
    expect(LISTED.filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V102 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V102 ')[1].split('\n  // V')[0];
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v102.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(10);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
