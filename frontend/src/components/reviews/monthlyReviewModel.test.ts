import { describe, expect, it } from 'vitest';
import { aDream, aGoal, aReview, aStep } from '../../test/builders';
import type { ReviewPeriod } from '../../types/vision';
import {
  decisionLine, draftOfMonth, initialMonthlyAnswers, missingLine, monthlyRequestFrom, reviewDreams, streamlineCandidates,
} from './monthlyReviewModel';

const PERIOD: ReviewPeriod = {
  reviewType: 'MONTHLY', start: '2026-11-01', end: '2026-11-30', completed: [], stuck: [], overdue: [], waitingRequests: [],
  missing: [{ kind: 'OBSTACLE', id: 44, title: 'No access to the data' }],
};

describe('monthlyReviewModel (V81 phase 4)', () => {
  it('lists active dreams and the ones a review already decided on, with progress like the Vision Map', () => {
    const dreams = [
      aDream({ id: 1, status: 'ACTIVE' }),
      aDream({ id: 2, status: 'PAUSED' }),
      aDream({ id: 3, status: 'PAUSED' }),
      aDream({ id: 4, status: 'ACTIVE', archived: true }),
      aDream({ id: 5, status: 'ACTIVE', progressCustom: true, progressPercent: 90 }),
    ];
    const goals = [
      aGoal({ id: 1, dreamId: 1, progressPercent: 20 }), aGoal({ id: 2, dreamId: 1, progressPercent: 50 }),
      aGoal({ id: 3, dreamId: 1, progressPercent: 100, archived: true }), aGoal({ id: 4, dreamId: 5, progressPercent: 10 }),
    ];
    const shown = reviewDreams(dreams, goals, [2]);
    expect(shown.map((dream) => dream.id)).toEqual([1, 2, 5]);
    expect(shown[0].progress).toBe(35);
    expect(shown[2].progress).toBe(90);
  });

  it('writes decision and missing lines in words', () => {
    expect(decisionLine('D-001', 'Run', 'PAUSE', '')).toBe('D-001 Run: Pause');
    expect(decisionLine(null, 'Run', 'KEEP', ' on track ')).toBe('Run: Keep (on track)');
    expect(missingLine({ kind: 'GAP', id: 1, title: 'Statistics', dreamTitle: 'Research' })).toBe('Gap: Statistics (Research)');
  });

  it('keeps every line of a finished review, and sends back the text this review does not ask about', () => {
    const finished = aReview({
      reviewType: 'MONTHLY', draft: false, blockedTasks: 'Obstacle with no helper: No access to the data\nTime',
      completedTasks: 'Wrote two chapters', lessonsLearned: 'Rest more', nextActions: 'Call Dara', summary: 'Older notes',
    });
    const answers = initialMonthlyAnswers(finished, PERIOD);
    expect(answers.elseMissing).toBe('Obstacle with no helper: No access to the data\nTime');
    expect(answers.summaryRest).toBe('Older notes');
    const request = monthlyRequestFrom(answers, PERIOD, { draft: false, live: false, existing: finished, dreams: [] });
    expect(request).toMatchObject({
      blockedTasks: 'Obstacle with no helper: No access to the data\nTime', completedTasks: 'Wrote two chapters',
      lessonsLearned: 'Rest more', nextActions: 'Call Dara', summary: 'Older notes', dreamDecisions: [], topItems: [],
    });
    expect(request.gratitudeNote).toBeUndefined();
  });

  it('offers open goals and steps to streamline, and finds a month\'s draft', () => {
    const candidates = streamlineCandidates(
      [aGoal({ id: 1, code: 'G-001', title: 'Open' }), aGoal({ id: 2, title: 'Done', status: 'COMPLETED' })],
      [aStep({ id: 3, code: 'S-003', title: 'Next step' })],
    );
    expect(candidates.map((item) => [item.line, item.anchor])).toEqual([['G-001 Open', { goalId: 1 }], ['S-003 Next step', { stepId: 3 }]]);
    const reviews = [
      aReview({ id: 1, reviewType: 'MONTHLY', draft: true, reviewDate: '2026-10-31T20:00:00' }),
      aReview({ id: 2, reviewType: 'MONTHLY', draft: true, reviewDate: '2026-11-03T09:00:00' }),
    ];
    expect(draftOfMonth(reviews, '2026-11')?.id).toBe(2);
    expect(draftOfMonth(reviews, '2026-12')).toBeNull();
  });
});
