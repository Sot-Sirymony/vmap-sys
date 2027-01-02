import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V134 (NFR-134-10): My situation has a Khmer entry for every string (drafts, with a review file). */
const CHANGED = [
  'pages/MySituationPage.tsx', 'pages/BuildMyPlanPage.tsx', 'components/situation/situationParts.ts', 'components/situation/EntryRows.tsx',
  'components/situation/SituationCard.tsx', 'components/situation/PartCard.tsx', 'components/situation/MarkBoxes.tsx',
  'components/situation/OwnFieldsCard.tsx', 'components/situation/FilesCard.tsx', 'components/situation/ReadDialog.tsx',
  'components/situation/FactRow.tsx', 'components/strengths/CompareDialog.tsx', 'components/strengths/ComparisonRow.tsx',
  'components/strengths/SituationSummary.tsx', 'components/strengths/TopGaps.tsx', 'components/strengths/GapActionDialog.tsx',
  'components/strengths/GapCoverDialog.tsx', 'pages/StrengthsPage.tsx',
  'components/money/AmountField.tsx', 'components/money/DreamMoneyDialog.tsx', 'components/money/CostSum.tsx', 'components/money/DreamMoneyCard.tsx',
  'components/money/EarlyWarnings.tsx', 'components/money/warningTexts.ts', 'components/money/ShortageDialog.tsx',
  'components/money/StepCostLine.tsx', 'components/money/PaidDialog.tsx', 'components/money/GoalCostLine.tsx',
  'components/situation/CoachSituationView.tsx', 'components/situation/ShareSituationDialog.tsx', 'components/situation/ShareWithCoachCard.tsx',
  'components/coaching/participant/SituationCard.tsx', 'components/strengths/ChangesSummary.tsx',
];

describe('V134 Khmer entries', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const missing = interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8')).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
