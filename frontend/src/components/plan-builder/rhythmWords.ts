import { tr } from '../../i18n/translate';
import type { ReviewRhythmChoice, Weekday } from '../../types/vision';
import { LAST_DAY } from './draftModel';

const WEEKDAY_NAMES: Record<Weekday, string> = {
  MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday',
};

/** V31 v1 step 3: the review rhythm in words, for the summary. */
export function rhythmWords(rhythm: ReviewRhythmChoice | null | undefined) {
  if (!rhythm) {
    return tr('No review rhythm chosen yet.');
  }
  const parts = [
    rhythm.daily ? tr('daily check-in') : null,
    rhythm.weeklyDay ? tr('weekly on {day}', { day: tr(WEEKDAY_NAMES[rhythm.weeklyDay]) }) : null,
    rhythm.monthlyDay === LAST_DAY ? tr('monthly on the last day') : rhythm.monthlyDay ? tr('monthly on day {day}', { day: rhythm.monthlyDay }) : null,
    rhythm.quarterly ? tr('quarterly') : null,
  ].filter((part): part is string => part !== null);
  return parts.length ? tr('Reviews: {list}.', { list: parts.join(', ') }) : tr('No reviews chosen.');
}
