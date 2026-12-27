import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { WHEN_TO_USE } from '../components/growth/WhenToUse';
import { km } from './km';

/** V107 (NFR-107-05): every new text has a Khmer entry, as a draft for the reviewer. */
const CHANGED = [
  'components/growth/AddToPlan.tsx',
  'components/assessment/AssessmentHelpers.tsx',
  'components/growth/CheckProgress.tsx',
  'components/growth/FullChainCheck.tsx',
  'components/growth/LogPage.tsx',
  'components/growth/PrivacyLine.tsx',
  'components/growth/WhenToUse.tsx',
  'components/modules/LessonBar.tsx',
  'components/modules/ModuleElsewhereCard.tsx',
  'components/modules/ModulesListHelpers.tsx',
  'components/modules/WhereIAmCard.tsx',
  'components/record-detail/GoalSetbacksLine.tsx',
  'hooks/useArchiveUndo.ts',
  'pages/AssessmentPage.tsx',
  'pages/ChainPlansPage.tsx',
  'pages/CharacterLogPage.tsx',
  'pages/ConnectClaudeHelpPage.tsx',
  'pages/CriticismLogPage.tsx',
  'pages/JournalPage.tsx',
  'pages/ModuleDetailPage.tsx',
  'pages/ModulesPage.tsx',
  'pages/PassionCheckPage.tsx',
  'pages/ProfileAssessmentPage.tsx',
  'pages/RelationshipLogPage.tsx',
  'pages/SetbacksPage.tsx',
  'pages/StrengthsPage.tsx',
  'pages/VersesPage.tsx',
  'pages/WorkStylePage.tsx',
  'utils/barrierStrength.ts',
];

/** Chosen by a kind, or kept in a list, so not written inside t(). */
const LISTED: string[] = [
  ...Object.values(WHEN_TO_USE),
  'Practise this barrier', 'Take the full check', 'Write a plan for your focus barrier', 'Focus barrier: {chain}', 'Dream and barriers',
  'More about the six barriers', 'Linked barrier', 'Your full check is open to take.',
  'Tasks can be read by your coach and in plans you share. Change the words if you need to.',
  'Tasks can be read in plans you share. Change the words if you need to.',
  'Do you also want to archive {what}?', 'Archive it too',
  'This week, write one criticism you heard in the Criticism Log, and the useful part of it.', 'Criticism Log',
];

describe('Khmer for V107', () => {
  it('has every text of the changed files', () => {
    const texts = CHANGED.flatMap((file) => interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8')));
    expect([...new Set([...texts, ...LISTED])].filter((text) => !(text in km))).toEqual([]);
  });

  it('lists every V107 draft for the Khmer reviewer', () => {
    const block = readFileSync(resolve(__dirname, 'km.ts'), 'utf8').split('// V107 ')[1].split('\n  // V')[0];
    const csv = readFileSync(resolve(__dirname, '../../../docs/km-review-v107.csv'), 'utf8');
    const keys = [...block.matchAll(/^ {2}'(.+?)': '/gm)].map((match) => match[1].replaceAll("\\'", "'"));
    expect(keys.length).toBeGreaterThan(10);
    expect(keys.filter((key) => !csv.includes(`"${key.replaceAll('"', '""')}"`))).toEqual([]);
  });
});
