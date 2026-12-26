import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V99 (BRD V99.0.0, NFR-99-06): the shorter forms have a Khmer entry for every string. */
const CHANGED = [
  'components/coaching/ClarityQuestion.tsx',
  'components/common/CrudModalForm.tsx',
  'components/common/MoreDetails.tsx',
  'components/common/RankField.tsx',
  'components/communication/CommunicationHelpers.tsx',
  'components/communication/MessageFormFields.tsx',
  'components/forms/DreamFormFields.tsx',
  'components/forms/GoalFormFields.tsx',
  'components/forms/StepFormFields.tsx',
  'components/forms/TaskFormFields.tsx',
  // Phase 3: the first minutes.
  'components/coaching/QuickCheckCard.tsx',
  'components/common/ParentFirstDialog.tsx',
  'components/today/FirstPlanBlock.tsx',
  'pages/BuildMyPlanPage.tsx',
  'pages/DreamCoachStartPage.tsx',
  'pages/DreamsPage.tsx',
  'pages/GoalsPage.tsx',
  'pages/PlanBuilderPage.tsx',
  'pages/StepsPage.tsx',
  'pages/TasksBoardPage.tsx',
  'pages/TodayPage.tsx',
  'pages/VisionAreasPage.tsx',
];

/** Words that reach the screen through a table, and the two of S-4 (FR-99-26). */
const NAMED = ['Your dream', 'Goals', 'Steps', 'Your first task', 'Add goals', 'Add steps', 'Add my first task', 'Read', 'Captured', 'Planned', 'Reflected'];

describe('V99 Khmer entries (NFR-99-06)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the words shown from a table (S-4)', () => {
    expect(NAMED.filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V99 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V99 ')[1].split('\n  // V')[0];
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v99.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(10);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
