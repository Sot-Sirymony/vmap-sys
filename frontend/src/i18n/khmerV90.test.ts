import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FAILURE_WORDS } from '../components/ai/assistant/batch/BatchMetricsCard';
import { KIND_WORDS, REASONS, ROW_WORDS, STATE_WORDS, TITLE_WORDS } from '../components/ai/assistant/batch/planBatchText';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V90 (BRD V90.0.0, NFR-90-07): every string of the batch cards, the list and the admin's counts, in Khmer. */
const CHANGED = ['PlanBatchCard.tsx', 'PlanBatchRows.tsx', 'PlanBatchesCard.tsx', 'BatchMetricsCard.tsx', 'planBatchText.ts']
  .map((file) => `components/ai/assistant/batch/${file}`);

const LISTED = [
  ...Object.values(KIND_WORDS).flat(), ...Object.values(ROW_WORDS), ...Object.values(TITLE_WORDS), ...Object.values(STATE_WORDS),
  ...Object.values(FAILURE_WORDS), ...REASONS, 'Undone', 'Open', 'Close',
  // The fixed replies of the assistant around a batch.
  'Due date', 'Start date', 'Target date', 'Priority', 'Status', 'Description', 'Name', 'Title', 'Item',
];

describe('V90 Khmer entries (NFR-90-07)', () => {
  it.each([...CHANGED, 'components/ai/DreamCoachLauncher.tsx'])('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the words passed by name and the server\'s fixed reasons', () => {
    expect(LISTED.filter((text) => !(text in km))).toEqual([]);
  });
});
