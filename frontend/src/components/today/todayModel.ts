import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { DailyPlan, DailyPlanItem, DayHours, Priority } from '../../types/vision';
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

/**
 * V55 (FR-55-03): the groups of Your day, in the order they show. Each item
 * is in one group only, the first that fits: Focus, Stuck, Waiting on others,
 * Late, Due today, In progress, Coming up. Done today is apart (BRD 52).
 */
export const DAY_GROUPS = ['focus', 'stuck', 'waiting', 'late', 'dueToday', 'inProgress', 'comingUp', 'doneToday'] as const;
export type DayGroupName = typeof DAY_GROUPS[number];
export type DayGroups = Record<DayGroupName, DailyPlanItem[]>;

export const EMPTY_GROUPS: DayGroups = { focus: [], stuck: [], waiting: [], late: [], dueToday: [], inProgress: [], comingUp: [], doneToday: [] };

/** FR-52-04, FR-55-03: the groups, from the new fields, or from `items` on an older server. */
export function groupsOf(plan: DailyPlan): DayGroups {
  const late = plan.late ?? plan.items.filter((item) => item.overdue)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const dueToday = plan.dueToday ?? plan.items.filter((item) => !item.overdue);
  const more = plan.groups;
  return {
    focus: more?.focus ?? [],
    stuck: more?.stuck ?? [],
    waiting: more?.waiting ?? [],
    late,
    dueToday,
    inProgress: more?.inProgress ?? [],
    comingUp: more?.comingUp ?? [],
    doneToday: plan.doneToday ?? [],
  };
}

/** True when a not-done item is due before the date. */
export function isLate(item: DailyPlanItem, today: string): boolean {
  return Boolean(item.dueDate) && item.dueDate < today && item.status !== 'COMPLETED';
}

/**
 * FR-55-03: where an item belongs after its status changed on Today (outside
 * Focus): Stuck, Waiting, Late, Due today, In progress or Coming up.
 */
export function groupFor(item: DailyPlanItem, today: string): DayGroupName {
  if (item.status === 'BLOCKED') return 'stuck';
  if (item.status === 'WAITING') return 'waiting';
  if (isLate(item, today)) return 'late';
  if (item.dueDate === today) return 'dueToday';
  if (item.status === 'IN_PROGRESS') return 'inProgress';
  return 'comingUp';
}

/**
 * FR-52-01, FR-55-04, FR-55-05: the numbers of the summary. Focus items count
 * as to do or late; Stuck and Waiting are not work the user can do now
 * (BR-55-05), so they have their own counts.
 */
export function dayCounts(groups: DayGroups, today: string, doneMore = 0) {
  const focusLate = groups.focus.filter((item) => isLate(item, today)).length;
  return {
    toDo: groups.dueToday.length + groups.focus.length - focusLate,
    late: groups.late.length + focusLate,
    done: groups.doneToday.length + doneMore,
    stuck: groups.stuck.length,
    waiting: groups.waiting.length,
  };
}

const PRIORITY_RANK: Record<Priority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

/** FR-55-06: Plan my day lists the oldest late first, then by priority, then by title. */
export function byLatenessThenPriority(a: DailyPlanItem, b: DailyPlanItem): number {
  const due = (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999');
  if (due !== 0) return due;
  return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) || a.title.localeCompare(b.title);
}

/**
 * V111 (FR-111-11): what Plan my day offers after the Focus: late and due work, then what was planned for this
 * week, then the rest, each part in the order of byLatenessThenPriority.
 */
export function planCandidates(groups: DayGroups): DailyPlanItem[] {
  const others = [...groups.inProgress, ...groups.comingUp];
  return [
    [...groups.late, ...groups.dueToday],
    others.filter((item) => item.plannedThisWeek),
    others.filter((item) => !item.plannedThisWeek),
  ].flatMap((part) => part.sort(byLatenessThenPriority));
}

/** V111 (FR-111-10): "5 coming up this week · 3 planned". */
export function comingUpLabel(items: DailyPlanItem[]): string {
  const planned = items.filter((item) => item.plannedThisWeek).length;
  return planned
    ? tr('{count} coming up this week · {planned} planned', { count: items.length, planned })
    : tr('{count} coming up this week', { count: items.length });
}

const tenth = (hours: number) => Math.round(hours * 10) / 10;

/** V111 (FR-111-16, FR-111-17): how full a day is, in words: "Full: about 7 h of 4 h". */
export function dayFill(day: Pick<DayHours, 'plannedHours' | 'workDay'>, dailyHours?: number | null): string {
  const hours = tenth(day.plannedHours);
  if (!day.workDay || !dailyHours) return tr('about {hours} h planned', { hours });
  return tr(hours > dailyHours ? 'Full: about {hours} h of {daily} h' : 'about {hours} h of {daily} h', { hours, daily: tenth(dailyHours) });
}

/** V111 (FR-111-15): everything due on one day, whatever its group, with the hours the strip and Pick a day name. */
export function dueOn(groups: DayGroups, date: string): DailyPlanItem[] {
  const { doneToday: _done, ...open } = groups;
  return Object.values(open).flat().filter((item) => item.dueDate === date).sort(byLatenessThenPriority);
}

/** FR-55-08: Move some offers the lowest priority first. */
export function lowestPriorityFirst(a: DailyPlanItem, b: DailyPlanItem): number {
  return (PRIORITY_RANK[b.priority] ?? 9) - (PRIORITY_RANK[a.priority] ?? 9) || a.title.localeCompare(b.title);
}

/**
 * FR-55-08: estimated hours of Focus, Late and Due today (not Stuck or
 * Waiting); items without an estimate are counted, never guessed.
 */
export function loadOf(groups: DayGroups): { plannedHours: number; unestimated: number } {
  return hoursOf([...groups.focus, ...groups.late, ...groups.dueToday]);
}

/** The estimated hours of some items, and how many have no estimate. */
export function hoursOf(items: DailyPlanItem[]): { plannedHours: number; unestimated: number } {
  let plannedHours = 0;
  let unestimated = 0;
  for (const item of items) {
    const hours = item.details?.estimatedHours;
    if (hours != null && hours > 0) plannedHours += Number(hours);
    else unestimated += 1;
  }
  return { plannedHours: Math.round(plannedHours * 10) / 10, unestimated };
}

/** FR-55-10: the why line, up to 120 characters; empty when the dream has no why. */
export function whyLine(item: DailyPlanItem): string {
  const why = item.details?.dreamWhy?.trim();
  if (!why || !item.dreamTitle) return '';
  const text = tr('For {dream}: {why}', { dream: item.dreamTitle, why });
  return text.length > 120 ? `${text.slice(0, 119).trimEnd()}…` : text;
}

/** FR-55-06: "Not today" hides the Plan my day invitation on this device until the date changes. */
const PLAN_INVITE_KEY = 'vms.today.planInviteHidden';

export function planInviteHidden(date: string): boolean {
  try {
    return window.localStorage.getItem(PLAN_INVITE_KEY) === date;
  } catch {
    return false;
  }
}

export function hidePlanInvite(date: string) {
  try {
    window.localStorage.setItem(PLAN_INVITE_KEY, date);
  } catch {
    // Private mode: hidden for this visit only.
  }
}

/** FR-55-13: the last known Start on Today choice for this user, so / can open Today at once. */
export function startOnTodayKey(userId: number | null | undefined): string {
  return `vms.today.startOnToday.${userId ?? 'anonymous'}`;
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

/** V118 (FR-118-21): "Your reminders do not arrive" stays away for a week after Not now, on this device. */
export const NOT_ARRIVING = 'not-arriving';
const NOT_ARRIVING_KEY = 'vms.today.notArrivingHiddenAt';
const NOT_ARRIVING_HIDDEN_MS = 7 * 24 * 60 * 60_000;

export function notArrivingHidden(): boolean {
  try {
    return Date.now() - Number(window.localStorage.getItem(NOT_ARRIVING_KEY) ?? 0) < NOT_ARRIVING_HIDDEN_MS;
  } catch {
    return false;
  }
}

export function hideNotArriving() {
  try {
    window.localStorage.setItem(NOT_ARRIVING_KEY, String(Date.now()));
  } catch {
    // Private mode: hidden for this visit only.
  }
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

/**
 * V71 (FR-71-09, Q-71-02): when Catch up is offered. Both thresholds live here
 * so they are easy to change: 5 or more late items, or 3 or more days without
 * plan activity with at least one late item.
 */
export const CATCH_UP_LATE = 5;
export const CATCH_UP_AWAY_DAYS = 3;

/** FR-71-11: the late items Catch up sorts, oldest first, then by priority (Plan my day's order). */
export function catchUpItems(groups: DayGroups, today: string): DailyPlanItem[] {
  const lateFocus = groups.focus.filter((item) => isLate(item, today));
  return [...groups.late, ...lateFocus].sort(byLatenessThenPriority);
}

export function offerCatchUp(lateCount: number, daysAway: number | null | undefined): boolean {
  if (lateCount >= CATCH_UP_LATE) return true;
  return lateCount >= 1 && (daysAway ?? 0) >= CATCH_UP_AWAY_DAYS;
}

/** BRD 131 (FR-131-09): the five indicators of Today. */
export type DayFilter = 'toDo' | 'late' | 'done' | 'stuck' | 'waiting';

/** FR-131-10: only the items an indicator counts, each still in its own group (FR-55-03). */
export function filterGroups(groups: DayGroups, filter: DayFilter | null, today: string): DayGroups {
  if (!filter) return groups;
  const only = { ...EMPTY_GROUPS };
  if (filter === 'toDo') return { ...only, focus: groups.focus.filter((item) => !isLate(item, today)), dueToday: groups.dueToday };
  if (filter === 'late') return { ...only, focus: groups.focus.filter((item) => isLate(item, today)), late: groups.late };
  if (filter === 'done') return { ...only, doneToday: groups.doneToday };
  return { ...only, [filter]: groups[filter] };
}

/** BRD 131 (D-131-7): which groups the person folded or opened today, kept on this device until the date changes. */
const FOLDS_KEY = 'vms.today.folds';

export function savedFolds(date: string): Record<string, boolean> {
  try {
    const saved = JSON.parse(window.localStorage.getItem(FOLDS_KEY) ?? 'null') as { date?: string; open?: Record<string, boolean> } | null;
    return saved?.date === date && saved.open ? saved.open : {};
  } catch {
    return {};
  }
}

export function saveFold(date: string, id: string, open: boolean) {
  try {
    window.localStorage.setItem(FOLDS_KEY, JSON.stringify({ date, open: { ...savedFolds(date), [id]: open } }));
  } catch {
    // Private mode: remembered for this visit only.
  }
}
