import { tr } from '../../i18n/translate';
import { formatDate, formatDateRange, monthName } from '../../i18n/formatDate';
import type { FollowUp, Review, ReviewType } from '../../types/vision';
import { addDays, mondayOf } from './weeklyReviewModel';

export type ReviewSpan = { type: ReviewType; start: string; end: string };

/** V108 (FR-108-10): the time a review is about; both days are inside it. The server's ReviewSpan says the same. */
export function spanOf(review: Pick<Review, 'reviewType' | 'reviewDate' | 'weekStart'>): ReviewSpan {
  const day = review.reviewDate.slice(0, 10);
  const [year, month] = day.split('-').map(Number);
  const firstOf = (months: number) => new Date(Date.UTC(year, months, 1)).toISOString().slice(0, 10);
  switch (review.reviewType) {
    case 'WEEKLY': {
      const start = review.weekStart ?? mondayOf(day);
      return { type: 'WEEKLY', start, end: addDays(start, 6) };
    }
    case 'MONTHLY':
      return { type: 'MONTHLY', start: firstOf(month - 1), end: addDays(firstOf(month), -1) };
    case 'QUARTERLY': {
      const first = month - 1 - ((month - 1) % 3);
      return { type: 'QUARTERLY', start: firstOf(first), end: addDays(firstOf(first + 3), -1) };
    }
    default:
      return { type: 'DAILY', start: day, end: day };
  }
}

/** "Dec 21 – 27, 2026", "December 2026", "Dec 24, 2026". */
export function spanWords({ type, start, end }: ReviewSpan): string {
  const first = new Date(`${start}T00:00:00`);
  if (type === 'MONTHLY') {
    return `${monthName(first, 'long')} ${first.getFullYear()}`;
  }
  return start === end ? formatDate(first, { year: true }) : formatDateRange(start, end);
}

/** V110 (FR-110-36): a month as YYYY-MM in words, "December 2026". */
export function monthWords(month: string): string {
  return spanWords({ type: 'MONTHLY', start: `${month}-01`, end: `${month}-01` });
}

export function reviewTime(review: Pick<Review, 'reviewType' | 'reviewDate' | 'weekStart'>): string {
  return spanWords(spanOf(review));
}

/** Reviews in the order of the time they are about, and a longer time after a shorter one that ends on the same day. */
export function reviewTimeOrder(review: Pick<Review, 'reviewType' | 'reviewDate' | 'weekStart'>): string {
  const { start, end } = spanOf(review);
  return `${end} ${String(Date.parse(end) - Date.parse(start)).padStart(12, '0')}`;
}

/** FR-108-11: what a review is about in one line: its summary, else the first line that says something. */
export function usefulLine(review: Review): string {
  const texts = [review.summary, review.completedTasks, review.lessonsLearned, review.nextWeekFocus, review.nextActions, review.blockedTasks, review.delayedTasks];
  return texts.flatMap((text) => (text ?? '').split('\n')).map((line) => line.trim()).find(Boolean) ?? '';
}

/** FR-108-11: "2 of 3 done" for the top 3 a review chose; empty without one. */
export function topThreeWords(review: Pick<Review, 'topItems'>): string {
  const items = review.topItems ?? [];
  return items.length === 0 ? '' : tr('{done} of {total} done', { done: items.filter((item) => item.done).length, total: items.length });
}

/** FR-108-03: "From your weekly review of Dec 21 – 27, 2026". */
export function fromReviewWords(followUp: Pick<FollowUp, 'reviewType' | 'reviewStart' | 'reviewEnd'>): string {
  const { reviewType, reviewStart, reviewEnd } = followUp;
  if (!reviewType || !reviewStart || !reviewEnd) return tr('From a review');
  const time = spanWords({ type: reviewType, start: reviewStart, end: reviewEnd });
  switch (reviewType) {
    case 'WEEKLY': return tr('From your weekly review of {time}', { time });
    case 'MONTHLY': return tr('From your monthly review of {time}', { time });
    case 'QUARTERLY': return tr('From your quarterly review of {time}', { time });
    default: return tr('From your daily review of {time}', { time });
  }
}

