import { describe, expect, it } from 'vitest';
import type { Review, ReviewPeriod, TaskItem, VisionStep } from '../../types/vision';
import {
  addDays, diligenceComplete, draftOfWeek, initialAnswers, isLive, mondayOf, requestFrom, stuckLine, topCandidates,
} from './weeklyReviewModel';

const period: ReviewPeriod = {
  reviewType: 'WEEKLY', start: '2026-12-14', end: '2026-12-20',
  completed: [
    { kind: 'TASK', id: 4, code: 'T-004', title: 'Search PubMed', status: 'COMPLETED', line: 'T-004 Search PubMed' },
    { kind: 'STEP', id: 2, code: 'S-002', title: 'Select topic', status: 'COMPLETED', line: 'S-002 Select topic' },
  ],
  stuck: [{ kind: 'TASK', id: 7, code: 'T-007', title: 'Get approval', status: 'BLOCKED', reason: 'Waiting for the board', line: 'T-007 Get approval' }],
  overdue: [{ kind: 'TASK', id: 9, code: 'T-009', title: 'Save articles', status: 'IN_PROGRESS', dueDate: '2026-12-18', line: 'T-009 Save articles' }],
  waitingRequests: [],
};

const options = { draft: false, live: true, weekStart: '2026-12-14', sundayOpen: false };

function aReview(overrides: Partial<Review>): Review {
  return { id: 5, reviewType: 'WEEKLY', reviewDate: '2026-12-20T18:00:00', archived: false, ...overrides };
}

describe('weekly review model (V81 phase 3)', () => {
  it('ticks the week\'s completed work for a new review and saves one line per item (FR-81-04, FR-81-09)', () => {
    const answers = initialAnswers(null, period);
    expect(answers.ticked).toEqual(['TASK:4', 'STEP:2']);
    const request = requestFrom({ ...answers, ticked: ['STEP:2'], extraMoved: 'Called Dr Lim' }, period, options);
    expect(request.completedTasks).toBe('S-002 Select topic\nCalled Dr Lim');
    expect(request.blockedTasks).toBe('T-007 Get approval: Waiting for the board');
    expect(request.delayedTasks).toBe('T-009 Save articles');
    expect(request.draft).toBe(false);
    expect(request).not.toHaveProperty('nextWeekFocus');
  });

  it('reopens a draft with its ticks and its own lines, without doubling the plan\'s lines', () => {
    const draft = aReview({
      draft: true,
      completedTasks: 'T-004 Search PubMed\nCalled Dr Lim',
      blockedTasks: 'T-007 Get approval: Waiting for the board\nNo time on Tuesdays',
    });
    const answers = initialAnswers(draft, period);
    expect(answers.ticked).toEqual(['TASK:4']);
    expect(answers.extraMoved).toBe('Called Dr Lim');
    expect(answers.inTheWay).toBe('No time on Tuesdays');
    expect(requestFrom(answers, period, { ...options, draft: true }).blockedTasks)
      .toBe('T-007 Get approval: Waiting for the board\nNo time on Tuesdays');
  });

  it('keeps a finished review\'s stuck and late work as written (FR-81-25)', () => {
    const old = aReview({ completedTasks: 'Wrote the outline', blockedTasks: 'Laptop broke', delayedTasks: 'Ethics form' });
    expect(isLive(old)).toBe(false);
    const answers = initialAnswers(old, period);
    expect(answers.ticked).toEqual([]);
    const request = requestFrom(answers, period, { ...options, live: false });
    expect(request.completedTasks).toBe('Wrote the outline');
    expect(request.blockedTasks).toBe('Laptop broke');
    expect(request.delayedTasks).toBe('Ethics form');
  });

  it('sends the checkup only when all ten are answered, and gratitude only on finish (FR-81-07, FR-59.3)', () => {
    const answers = { ...initialAnswers(null, period), gratitude: 'My family' };
    expect(diligenceComplete(answers)).toBe(true);
    const partial = { ...answers, diligence: { ...answers.diligence, diligenceClearVision: true } };
    expect(diligenceComplete(partial)).toBe(false);
    expect(requestFrom(answers, period, { ...options, draft: true }).gratitudeNote).toBeUndefined();
    expect(requestFrom(answers, period, options).gratitudeNote).toBe('My family');
    expect(requestFrom(answers, period, options).diligenceClearVision).toBeUndefined();
  });

  it('sends the verse and focus only once they are open on Sunday', () => {
    const answers = { ...initialAnswers(null, period), nextWeekFocus: ' Two site visits ', topVerseId: '' };
    const request = requestFrom(answers, period, { ...options, sundayOpen: true });
    expect(request.nextWeekFocus).toBe('Two site visits');
    expect(request.topVerseId).toBe(0);
  });

  it('orders candidates: late, then due within a week, then by priority (FR-81-12)', () => {
    const task = (id: number, dueDate: string, priority: TaskItem['priority'], status: TaskItem['status'] = 'NOT_STARTED') =>
      ({ id, code: `T-00${id}`, title: `Task ${id}`, dueDate, priority, status, archived: false }) as TaskItem;
    const step = { id: 1, code: 'S-001', title: 'Step', targetDate: '2027-03-01', priority: 'CRITICAL', status: 'IN_PROGRESS', archived: false } as VisionStep;
    const list = topCandidates(
      [task(1, '2027-02-01', 'LOW'), task(2, '2026-12-23', 'LOW'), task(3, '2026-12-19', 'LOW'), task(4, '2026-12-23', 'HIGH'), task(5, '2026-12-01', 'HIGH', 'COMPLETED')],
      [step], '2026-12-21');
    expect(list.map((item) => `${item.kind}:${item.id}`)).toEqual(['TASK:3', 'TASK:4', 'TASK:2', 'STEP:1', 'TASK:1']);
    expect(list[0].overdue).toBe(true);
  });

  it('finds the week\'s Monday and the week\'s unfinished review', () => {
    expect(mondayOf('2026-12-20T18:00:00')).toBe('2026-12-14');
    expect(mondayOf('2026-12-21')).toBe('2026-12-21');
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    const reviews = [aReview({ id: 1, draft: false, weekStart: '2026-12-14' }), aReview({ id: 2, draft: true, weekStart: '2026-12-14' })];
    expect(draftOfWeek(reviews, '2026-12-14')?.id).toBe(2);
    expect(draftOfWeek(reviews, '2026-12-07')).toBeNull();
    expect(stuckLine(period.overdue[0])).toBe('T-009 Save articles');
  });
});
