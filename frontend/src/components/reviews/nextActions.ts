import type { ReviewFollowUp } from '../../types/vision';
import { addDays, mondayOf } from './weeklyReviewModel';

/** The longest line kept with its task on the server. */
export const LINE_LIMIT = 500;

/** V108 (FR-108-01): the lines of a review's next actions; text of older reviews reads the same way. */
export function actionLines(text: string | null | undefined): string[] {
  return (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
}

export type NextActionLine = { text: string; made?: ReviewFollowUp };

/** FR-108-03: each line with the task made from it. Two equal lines each find their own task. */
export function withTasks(lines: readonly string[], made: readonly ReviewFollowUp[]): NextActionLine[] {
  const left = [...made];
  return lines.map((text) => {
    const at = left.findIndex((item) => item.line === text.trim().slice(0, LINE_LIMIT).trim());
    return at === -1 ? { text } : { text, made: left.splice(at, 1)[0] };
  });
}

/** FR-108-02: the date a task from a review starts with: the Sunday that ends next week. */
export function endOfNextWeek(today: string): string {
  return addDays(mondayOf(today), 13);
}
