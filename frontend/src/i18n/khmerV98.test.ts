import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V98 (BRD V98.0.0, NFR-98-07): what V98 shows has a Khmer entry, and every draft is listed for the reviewer. */
const CHANGED = [
  'components/common/DataTable.tsx',
  'components/common/CommandPalette.tsx',
  'components/common/CrudModalForm.tsx',
  'components/common/DraftRestoreBar.tsx',
  'components/common/FilterPanel.tsx',
  'components/common/ListToolbar.tsx',
  'components/common/SearchBar.tsx',
  'components/growth/TopThreeScores.tsx',
  'components/support/JourneyHeader.tsx',
  'pages/CommunicationBuilderPage.tsx',
  'pages/DreamsPage.tsx',
  'pages/GoalsPage.tsx',
  'pages/HelpersPage.tsx',
  'pages/ObstaclesPage.tsx',
  'pages/PartnersPage.tsx',
  'pages/StepsPage.tsx',
  'pages/TasksBoardPage.tsx',
  'pages/VisionAreasPage.tsx',
  'pages/VisionTimelinePage.tsx',
  'pages/WhoCanHelpPage.tsx',
];

/** Chosen by a count or a state, so not found by name in the source. */
const LISTED = ['1 result', '{count} results', 'Score today', 'Hide the scores', 'Searching…',
  'Vision Areas', 'Dreams', 'Goals', 'Steps', 'Tasks', 'Obstacles', 'People', 'Resources', 'Requests'];

describe('V98 Khmer entries (NFR-98-07)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the labels passed by name', () => {
    expect(LISTED.filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V98 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V98 ')[1].split('\n  // V')[0];
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v98.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1]);
    expect(keys.length).toBeGreaterThan(5);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
