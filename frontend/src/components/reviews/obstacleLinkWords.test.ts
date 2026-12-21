import { describe, expect, it } from 'vitest';
import type { ReviewPeriodItem } from '../../types/vision';
import { obstacleLinkWords } from './WeeklyReviewSections';

const base: ReviewPeriodItem = { kind: 'TASK', id: 1, title: 'Get ethics approval', line: 'T-004 Get ethics approval', obstacleId: 44 };

describe('obstacleLinkWords (FR-81-10 with V80)', () => {
  it('says the obstacle next step in the words of the Obstacles page', () => {
    expect(obstacleLinkWords({ ...base, nextStep: 'FIND_HELP' })).toBe('Find help');
    expect(obstacleLinkWords({ ...base, nextStep: 'ASK', nextStepHelperName: 'Dara' })).toBe('Ask Dara');
    expect(obstacleLinkWords({ ...base, nextStep: 'ASK' })).toBe('Ask for help');
    expect(obstacleLinkWords({ ...base, nextStep: 'FOLLOW_UP', nextStepHelperName: 'Dara' })).toBe('Follow up with Dara');
    expect(obstacleLinkWords({ ...base, nextStep: 'WAITING', nextStepHelperName: 'Dara' })).toBe('Waiting on Dara');
    expect(obstacleLinkWords({ ...base, nextStep: 'CLOSE' })).toBe('Close');
  });

  it('falls back to Open the obstacle when there is no next step', () => {
    expect(obstacleLinkWords(base)).toBe('Open the obstacle');
  });
});
