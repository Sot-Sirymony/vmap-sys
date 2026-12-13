import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { DailyPlan, DailyPlanItem } from '../../types/vision';
import { localDateIso } from '../../utils/localDate';

/** "TASK-7" or "STEP-3": one row on Today. */
export function itemKey(item: Pick<DailyPlanItem, 'kind' | 'id'>): string {
  return `${item.kind}-${item.id}`;
}

/** yyyy-MM-dd plus a number of days, in local time. */
export function addDaysIso(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return localDateIso(date);
}

/** FR-52-07: "Next week" is the next Monday after the date. */
export function nextMondayIso(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  const daysAhead = ((8 - date.getDay()) % 7) || 7;
  return addDaysIso(iso, daysAhead);
}

/** Whole days from one yyyy-MM-dd to another. */
export function daysBetween(from: string, to: string): number {
  const start = new Date(`${from}T00:00:00`).getTime();
  const end = new Date(`${to}T00:00:00`).getTime();
  return Math.round((end - start) / 86_400_000);
}

/** A yyyy-MM-dd day in the user's language, e.g. "Dec 1" or "1 ធ្នូ". */
export function dayText(iso: string, weekday: boolean | 'short' = false): string {
  return formatDate(new Date(`${iso}T00:00:00`), { weekday });
}

/**
 * FR-52-05, FR-52-20: calm late wording. Under a week: "3 days late";
 * otherwise "Late since {date}" in the user's language. Never "Failed".
 */
export function lateText(dueDate: string, today: string): string {
  const days = daysBetween(dueDate, today);
  if (days <= 0) return '';
  if (days === 1) return tr('1 day late');
  if (days < 7) return tr('{count} days late', { count: days });
  return tr('Late since {date}', { date: dayText(dueDate) });
}

/** FR-52-04: the three groups, from the new fields, or from `items` on an older server. */
export function groupsOf(plan: DailyPlan): { late: DailyPlanItem[]; dueToday: DailyPlanItem[]; doneToday: DailyPlanItem[] } {
  const late = plan.late ?? plan.items.filter((item) => item.overdue)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const dueToday = plan.dueToday ?? plan.items.filter((item) => !item.overdue);
  return { late, dueToday, doneToday: plan.doneToday ?? [] };
}

/** FR-52-01: the day in numbers, and done ÷ (done + to do + late) as a percent. */
export function summaryOf(late: number, toDo: number, done: number): { percent: number; total: number } {
  const total = late + toDo + done;
  return { total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** FR-52-03: a notice hidden for today stays hidden on this device until the date changes. */
const HIDDEN_KEY = 'vms.today.hiddenNotices';

export function hiddenNotices(date: string): string[] {
  try {
    const raw = window.localStorage.getItem(HIDDEN_KEY);
    const saved = raw ? (JSON.parse(raw) as { date?: string; ids?: string[] }) : null;
    return saved?.date === date && Array.isArray(saved.ids) ? saved.ids : [];
  } catch {
    return [];
  }
}

export function hideNotice(date: string, id: string): string[] {
  const ids = [...new Set([...hiddenNotices(date), id])];
  try {
    window.localStorage.setItem(HIDDEN_KEY, JSON.stringify({ date, ids }));
  } catch {
    // Private mode: hidden for this visit only.
  }
  return ids;
}

/** FR-52-18: Close the day is offered in the header from 17:00 local time (Q-52-7). */
export const EVENING_HOUR = 17;

const line = (item: DailyPlanItem) => `- ${item.title} (${item.code})`;

/** The things Close the day reads, from the day's records (BR-52-15, no AI). */
export type DayRecord = {
  done: DailyPlanItem[];
  late: DailyPlanItem[];
  blocked: DailyPlanItem[];
  movedOrStarted: string[];
  firstTomorrow: DailyPlanItem | null;
};

/**
 * FR-52-18: the five daily questions, drafted from the day. Each answer stays
 * editable; nothing is saved until the user saves.
 */
export function draftDailyReview(day: DayRecord) {
  const listOr = (items: DailyPlanItem[], empty: string) => (items.length ? items.map(line).join('\n') : tr(empty));
  return {
    completedTasks: listOr(day.done, 'Nothing finished yet today.'),
    summary: day.movedOrStarted.length ? day.movedOrStarted.map((text) => `- ${text}`).join('\n') : '',
    delayedTasks: listOr(day.late, 'Nothing is late.'),
    blockedTasks: listOr(day.blocked, 'Nothing is blocked.'),
    nextActions: day.firstTomorrow ? line(day.firstTomorrow) : '',
  };
}
