import type { DateChange, DraftGoal, DraftStep, DraftTask, Dream, PlanDraftContent, ReviewRhythmChoice, TaskItem, VisionStep, Weekday } from '../../types/vision';
import { byStepOrder } from '../../utils/taskOrder';
import { SAVED_STEP, updateGoal, updateStep, updateTask } from './draftCore';

/**
 * V76 Phase 3 (FR-76-30 to FR-76-33): the dates of the draft as rows, what is
 * wrong with each, and proposed dates put in and taken out again. The dates
 * themselves are proposed by the server.
 */

/** What is wrong with a date, checked as the user types. The server checks the same rules again (R-02 to R-04). */
export type DateTrouble =
  | { kind: 'NONE'; use?: string }
  | { kind: 'PAST'; canBeToday: boolean }
  | { kind: 'AFTER_PARENT'; latest: string; parent: 'DREAM' | 'GOAL' | 'STEP'; canMoveParent: boolean }
  | { kind: 'BEFORE_WAITED'; earliest: string };

export type DateRow = {
  key: string;
  kind: 'GOAL' | 'STEP' | 'TASK';
  title: string;
  date?: string | null;
  /** New in this draft: its date can change here. */
  fresh: boolean;
  goalKey: string;
  stepKey?: string;
  /** The title of the step this one waits for. */
  after?: string;
  trouble?: DateTrouble;
};

type Parent = { kind: 'DREAM' | 'GOAL' | 'STEP'; date?: string | null; movable: boolean };

/** Every goal, step and task in plan order. Saved tasks show only under a step that gets new ones. */
export function dateRows(content: PlanDraftContent, dream: Pick<Dream, 'targetDate' | 'scheduleMode'>, planSteps: VisionStep[], planTasks: TaskItem[],
  today: string): DateRow[] {
  const top: Parent = { kind: 'DREAM', date: dream.targetDate, movable: dream.scheduleMode !== 'TOP_DOWN_FIXED' };
  return content.goals.flatMap((goal) => {
    const fresh = goal.existingId == null;
    const row: DateRow = { key: goal.key, kind: 'GOAL', title: goal.title, date: goal.targetDate, fresh, goalKey: goal.key };
    const parent: Parent = { kind: 'GOAL', date: goal.targetDate, movable: fresh };
    return [
      fresh ? { ...row, trouble: troubleWith(goal.targetDate, top, today) } : row,
      ...stepsInOrder(goal, planSteps).flatMap((step) => stepAndTasks(step, goal, parent, planSteps, planTasks, today)),
    ];
  });
}

type AnyStep = { saved?: VisionStep; draft?: DraftStep };

function stepsInOrder(goal: DraftGoal, planSteps: VisionStep[]): AnyStep[] {
  const saved = goal.existingId == null ? [] : planSteps.filter((step) => step.goalId === goal.existingId && !step.archived)
    .sort((left, right) => left.sequenceNumber - right.sequenceNumber || left.id - right.id);
  return [
    ...saved.map((step) => ({ saved: step, draft: goal.steps.find((item) => item.existingId === step.id) })),
    ...goal.steps.filter((step) => step.existingId == null).map((draft) => ({ draft })),
  ];
}

function stepAndTasks({ saved, draft }: AnyStep, goal: DraftGoal, parent: Parent, planSteps: VisionStep[], planTasks: TaskItem[], today: string): DateRow[] {
  const key = draft?.key ?? `saved:${saved?.id}`;
  const date = saved ? saved.targetDate : draft?.targetDate;
  const waited = saved ? undefined : waitedStep(goal, draft?.startsAfterKey, planSteps);
  const tasks = draft?.tasks ?? [];
  const under = { goalKey: goal.key, stepKey: key };
  const own: Parent = { kind: 'STEP', date, movable: !saved };
  return [
    { key, kind: 'STEP', title: saved?.title ?? draft?.title ?? '', date, fresh: !saved, goalKey: goal.key, after: waited?.title,
      trouble: saved ? undefined : troubleWith(date, parent, today, waited?.date) },
    ...(tasks.length > 0 && saved ? planTasks.filter((task) => task.stepId === saved.id && !task.archived).sort(byStepOrder) : [])
      .map((task): DateRow => ({ key: `saved:t${task.id}`, kind: 'TASK', title: task.title, date: task.dueDate, fresh: false, ...under })),
    ...tasks.map((task): DateRow => ({ key: task.key, kind: 'TASK', title: task.title, date: task.dueDate, fresh: true, ...under,
      trouble: troubleWith(task.dueDate, own, today) })),
  ];
}

function waitedStep(goal: DraftGoal, key: string | null | undefined, planSteps: VisionStep[]) {
  if (!key) {
    return undefined;
  }
  if (key.startsWith(SAVED_STEP)) {
    const step = planSteps.find((item) => item.id === Number(key.slice(SAVED_STEP.length)));
    return step && { title: step.title, date: step.targetDate };
  }
  const step = goal.steps.find((item) => item.key === key);
  return step && { title: step.title, date: step.targetDate };
}

/** The first thing to put right about a date, or nothing. Dates are YYYY-MM-DD, so they compare as text. */
function troubleWith(date: string | null | undefined, parent: Parent, today: string, waited?: string | null): DateTrouble | undefined {
  const latest = parent.date ?? undefined;
  if (!date) {
    return { kind: 'NONE', use: latest && latest >= today ? latest : undefined };
  }
  if (date < today) {
    return { kind: 'PAST', canBeToday: !latest || latest >= today };
  }
  if (latest && date > latest) {
    return { kind: 'AFTER_PARENT', latest, parent: parent.kind, canMoveParent: parent.movable };
  }
  return waited && date < waited ? { kind: 'BEFORE_WAITED', earliest: waited } : undefined;
}

/** A date the user chose for one row. */
export function setRowDate(content: PlanDraftContent, row: DateRow, date: string | null): PlanDraftContent {
  if (row.kind === 'GOAL') {
    return updateGoal(content, row.goalKey, { targetDate: date });
  }
  return row.kind === 'STEP'
    ? updateStep(content, row.goalKey, row.key, { targetDate: date })
    : updateTask(content, row.goalKey, row.stepKey ?? '', row.key, { dueDate: date });
}

/** The later date a row's new goal or step needs, on that goal or step. */
export function moveRowParent(content: PlanDraftContent, row: DateRow, date: string): PlanDraftContent {
  return row.kind === 'TASK'
    ? updateStep(content, row.goalKey, row.stepKey ?? '', { targetDate: date })
    : updateGoal(content, row.goalKey, { targetDate: date });
}

/**
 * Puts proposed dates in the draft, or takes them out again. Only a date that
 * is still what the proposal says is changed, so later edits stay. The items
 * do not count as edited: a suggested step still waits for approval.
 */
export function applyDateChanges(content: PlanDraftContent, changes: DateChange[], back = false): PlanDraftContent {
  const byKey = new Map(changes.map((change) => [change.itemKey, change]));
  const next = (key: string, date?: string | null) => {
    const change = byKey.get(key);
    const from = (back ? change?.to : change?.from) ?? null;
    return change && (date ?? null) === from ? (back ? change.from : change.to) ?? null : date;
  };
  return {
    ...content,
    goals: content.goals.map((goal) => ({
      ...goal,
      targetDate: goal.existingId == null ? next(goal.key, goal.targetDate) : goal.targetDate,
      steps: goal.steps.map((step) => ({
        ...step,
        targetDate: step.existingId == null ? next(step.key, step.targetDate) : step.targetDate,
        tasks: step.tasks.map((task) => ({ ...task, dueDate: next(task.key, task.dueDate) })),
      })),
    })),
  };
}

export type HourItem = { key: string; goalKey: string; stepKey: string; kind: 'STEP' | 'TASK'; title: string; item: DraftStep | DraftTask };

/** FR-76-37: new tasks, and new steps without tasks, that have no estimate. */
export function itemsWithoutHours(content: PlanDraftContent): HourItem[] {
  return content.goals.flatMap((goal) => goal.steps.flatMap((step): HourItem[] => {
    const place = { goalKey: goal.key, stepKey: step.key };
    const own: HourItem[] = step.existingId == null && step.tasks.length === 0
      ? [{ key: step.key, kind: 'STEP', title: step.title, item: step, ...place }] : [];
    return [...own, ...step.tasks.map((task): HourItem => ({ key: task.key, kind: 'TASK', title: task.title, item: task, ...place }))]
      .filter(({ item }) => !item.estimatedHours);
  }));
}

/** FR-76-39: 31 stands for the last day of the month. */
export const LAST_DAY = 31;
const WEEKDAY_ORDER: Weekday[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/** The next day of each chosen review, from today on. */
export function nextReviews(rhythm: ReviewRhythmChoice, today: Date): { daily?: Date; weekly?: Date; monthly?: Date; quarterly?: Date } {
  const [year, month, date] = [today.getFullYear(), today.getMonth(), today.getDate()];
  const monthly = (ahead: number) => {
    const last = new Date(year, month + ahead + 1, 0).getDate();
    return new Date(year, month + ahead, Math.min(rhythm.monthlyDay ?? 1, last));
  };
  const quarter = new Date(year, Math.floor(month / 3) * 3, 1);
  const start = new Date(year, month, date);
  return {
    daily: rhythm.daily ? start : undefined,
    weekly: rhythm.weeklyDay
      ? new Date(year, month, date + ((WEEKDAY_ORDER.indexOf(rhythm.weeklyDay) - today.getDay() + 7) % 7)) : undefined,
    monthly: rhythm.monthlyDay ? (monthly(0) >= start ? monthly(0) : monthly(1)) : undefined,
    quarterly: rhythm.quarterly ? (quarter >= start ? quarter : new Date(year, quarter.getMonth() + 3, 1)) : undefined,
  };
}
