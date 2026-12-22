import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ObstacleType } from '../types/vision';
import { HELPER_CATEGORIES } from '../utils/helperCategories';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V76 (BRD V76.0.0, NFR-76-08): every string of the gap flow in Build my plan, and its server messages, in Khmer. */
const CHANGED = [
  'components/plan-builder/GapHelpers.tsx',
  'components/plan-builder/GapSheet.tsx',
  'components/plan-builder/GapsSummary.tsx',
  'components/plan-builder/HelpersStage.tsx',
  'components/plan-builder/ReviewStage.tsx',
  'components/plan-builder/QuickAdd.tsx',
  'components/plan-builder/StepNeeds.tsx',
  'components/plan-builder/StepSwitcher.tsx',
  'components/plan-builder/StepTasks.tsx',
  'components/plan-builder/StepsCoverage.tsx',
  'components/plan-builder/StepsStage.tsx',
  'components/plan-builder/TaskChips.tsx',
  'components/plan-builder/TaskRow.tsx',
  'components/plan-builder/TasksStage.tsx',
  'components/plan-builder/draftGaps.ts',
];

/** The rule messages the server sends, and the texts passed to tr() by name. */
const LISTED = [
  'A gap on this step does not say what is missing.', 'Say what exactly is missing.', 'These steps wait for each other.',
  'Let one of them start any time.', 'This step is missing something and has no helper yet.',
  'Say if the step has everything it needs, or what is missing.',
  // Phase 2: tasks.
  "This task is due after its step's date ({date}).", "This task can't start yet but does not say why.",
  "This task can't start yet and has no helper.", 'Add a helper, or a step to find one.', '15 min', '30 min', '1 h', '2 h', 'Half day (4 h)',
];

/** FR-76-07: the line for each kind of gap, as usualHelp() writes it. */
const usualHelpLines = () => {
  const source = readFileSync(resolve(__dirname, '../utils/helperCategories.ts'), 'utf8');
  return HELPER_CATEGORIES.map(({ type }: { type: ObstacleType }) =>
    new RegExp(`${type}: '([^']+ usually helps)'`).exec(source)?.[1] ?? type);
};

describe('V76 Khmer entries (NFR-76-08)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the server messages and the line for each kind of gap', () => {
    expect([...LISTED, ...usualHelpLines()].filter((text) => !(text in km))).toEqual([]);
  });
});
