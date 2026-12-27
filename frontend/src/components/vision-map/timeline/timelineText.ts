import { formatDate } from '../../../i18n/formatDate';
import { currentLanguage, tr } from '../../../i18n/translate';
import type { TimelineKind, TimelineRow, WorkedOutReason } from '../../../utils/timeline';
import { dayToDate } from './timelineScale';

/*
 * Plain English is stored here and translated where it is shown, so a change
 * of language is picked up (tr() at module level would freeze English).
 */

export const KIND_LABEL: Record<TimelineKind, string> = {
  dream: 'Dream',
  goal: 'Goal',
  step: 'Step',
  task: 'Task',
};

/** FR-49-05: why a start date was worked out, as a sentence. */
const START_SENTENCE: Record<WorkedOutReason, string> = {
  'task-no-start': 'No start date, so shown on its due date',
  'from-first-task': 'Start date worked out from its first task',
  'after-previous-step': 'Start date worked out: the day after the previous step ends',
  'from-goal': 'Start date worked out from its goal',
  'from-first-step': 'Start date worked out from its first step',
  'from-dream': 'Start date worked out from its dream',
  'from-first-goal': 'Start date worked out from its first goal',
  'from-created': 'Start date worked out: the day the dream was created',
  'from-today': 'No start date yet, so shown from today',
  'from-last-task': 'Start date worked out from its last task',
  'from-last-step': 'Start date worked out from its last step',
  'from-last-goal': 'Start date worked out from its last goal',
  'clamped-to-end': 'Start date kept on its end date',
};

/** FR-49-05: why an end date was worked out, as a sentence. */
const END_SENTENCE: Partial<Record<WorkedOutReason, string>> = {
  'from-last-task': 'End date worked out from its last task',
  'from-last-step': 'End date worked out from its last step',
  'from-last-goal': 'End date worked out from its last goal',
  'from-goal': 'End date worked out from its goal',
  'from-dream': 'End date worked out from its dream',
};

const RUNS_PAST: Record<Exclude<TimelineKind, 'task'>, string> = {
  dream: 'Runs {days} day(s) past its dream',
  goal: 'Runs {days} day(s) past its goal',
  step: 'Runs {days} day(s) past its step',
};

/** The kind of a row's parent, from its key (`goal-10` → goal). */
export function parentKind(row: Pick<TimelineRow, 'parentKey'>): Exclude<TimelineKind, 'task'> | null {
  const kind = row.parentKey?.split('-')[0];
  return kind === 'dream' || kind === 'goal' || kind === 'step' ? kind : null;
}

/** FR-49-11: a day as "Fri, Dec 20" (or its Khmer form). */
export function shortDay(day: number, year?: boolean, weekday = true) {
  return formatDate(dayToDate(day), { weekday: weekday && 'short', year });
}

/** A day with its year, as "20 Dec 2026", for the names of bars and the Table. */
export function barDay(day: number) {
  const date = dayToDate(day);
  return currentLanguage() === 'km'
    ? formatDate(date, { year: true })
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** FR-124-08: the days in view, as "Dec 23, 2026 – Jan 5, 2027", or "Dec 1 – Dec 14, 2026" in one year. */
export function daysInViewText(first: number, last: number) {
  const [from, to] = [dayToDate(first), dayToDate(last)];
  return `${formatDate(from, { year: from.getFullYear() !== to.getFullYear() })} – ${formatDate(to, { year: true })}`;
}

/** An ISO day (yyyy-mm-dd) as "Fri, Dec 20". */
export function shortIsoDay(iso: string) {
  const [year, month, date] = iso.slice(0, 10).split('-').map(Number);
  return formatDate(new Date(year, month - 1, date), { weekday: 'short' });
}

/** How many days a row runs past its parent's end (0 when it does not). */
export function overrunDays(row: Pick<TimelineRow, 'overrunFrom' | 'end'>) {
  return row.overrunFrom === null ? 0 : row.end - row.overrunFrom + 1;
}

/**
 * FR-49-05: plain sentences for every mark on a bar, in the order a reader
 * needs them. They are the tooltip's body and the bar's accessible
 * description, so the chart reads without the legend.
 */
export function barSentences(row: TimelineRow): string[] {
  const sentences: string[] = [];
  if (row.overdueDays > 0) sentences.push(tr('{days} day(s) late', { days: row.overdueDays }));
  if (row.blocked) sentences.push(row.blockerReason ? tr('Blocked: {reason}', { reason: row.blockerReason }) : tr('Blocked'));
  const parent = parentKind(row);
  if (row.overrunFrom !== null && parent) sentences.push(tr(RUNS_PAST[parent], { days: overrunDays(row) }));
  if (row.startWorkedOut) sentences.push(tr(START_SENTENCE[row.startWorkedOut]));
  if (row.endWorkedOut) sentences.push(tr(END_SENTENCE[row.endWorkedOut] ?? 'End date worked out'));
  if (row.completedOn !== null) {
    const difference = row.completedOn - row.end;
    const date = shortDay(row.completedOn);
    if (difference < 0) sentences.push(tr('Completed on {date}, {days} day(s) early', { date, days: -difference }));
    else if (difference > 0) sentences.push(tr('Completed on {date}, {days} day(s) late', { date, days: difference }));
    else sentences.push(tr('Completed on {date}', { date }));
  }
  if (row.overrunDetail) sentences.push(row.overrunDetail);
  return sentences;
}
