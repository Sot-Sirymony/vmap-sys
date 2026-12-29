import type { VisionStep } from '../../types/vision';

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso}T00:00Z`);

/**
 * V134 (6.6): a cost is needed on the start date, or on the target date when there is no start. The day that counts becomes
 * the new date, and a step with both keeps its length.
 */
export function movedDates(step: Pick<VisionStep, 'startDate' | 'targetDate'>, date: string): { startDate: string | null; targetDate?: string } {
  if (!step.startDate) return { startDate: null, targetDate: date };
  if (!step.targetDate) return { startDate: date };
  const moved = utc(step.targetDate) + utc(date) - utc(step.startDate);
  return { startDate: date, targetDate: new Date(Math.round(moved / DAY) * DAY).toISOString().slice(0, 10) };
}
