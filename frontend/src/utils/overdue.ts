import { localDateIso } from './localDate';

/** Before today on the person's own calendar, the same day RelativeDate counts from; the UTC day can be another one. */
export function isOverdue(dueOrTargetDate: string | undefined, status: string): boolean {
  if (!dueOrTargetDate || status === 'COMPLETED') {
    return false;
  }
  return dueOrTargetDate < localDateIso();
}
