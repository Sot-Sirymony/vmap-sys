import { describe, expect, it } from 'vitest';
import type { PlanStatusStage } from '../../types/vision';
import { rowDetail } from './checklistText';

function strengths(numbers: Record<string, number>): PlanStatusStage {
  return { key: 'STRENGTHS', label: 'Strengths and gaps', done: false, detail: '', group: 'EXTRA', state: 'TODO', numbers };
}

describe('rowDetail for Strengths and gaps (V79 FR-79-04)', () => {
  it('names a gap without a plan first, then an important item without an example', () => {
    expect(rowDetail(strengths({ started: 1, uncoveredGaps: 1, missingExamples: 2 })))
      .toBe('1 important gap still without a way to cover it.');
    expect(rowDetail(strengths({ started: 1, uncoveredGaps: 0, missingExamples: 1 })))
      .toBe('1 important item still without a real example.');
    expect(rowDetail(strengths({ started: 1, uncoveredGaps: 0, missingExamples: 3 })))
      .toBe('3 important items still without a real example.');
  });

  it('reads as before for a server that does not send the example count', () => {
    expect(rowDetail(strengths({ started: 1, uncoveredGaps: 0 }))).toBe('Add at least one strength and one weakness.');
  });
});
