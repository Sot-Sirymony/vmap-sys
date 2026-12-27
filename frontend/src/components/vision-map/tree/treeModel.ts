import { TASKS_ALL_OPEN } from '../../../utils/timeline';
import { isInView, type Hideable } from '../../../utils/visibility';
import type { Dream, Goal, TaskItem, VisionStep } from '../../../types/vision';
import { personNow } from '../../../utils/localDate';

/**
 * BRD 47: the Tree's pure logic, kept apart from rendering so it can be tested
 * on its own and the component stays small (NFR-47-06). Nothing here changes a
 * business rule: it only decides what is shown, in which order, and what needs
 * attention.
 */

export type RowKind = 'dream' | 'goal' | 'step' | 'task';

export type RowInfo = {
  key: string;
  kind: RowKind;
  level: number;
  parentKey: string | null;
  collapsible: boolean;
};

/** FR-47-04: the quick filters in the toolbar. */
export type QuickFilter = 'attention' | 'week' | 'hideCompleted';
export const QUICK_FILTERS: QuickFilter[] = ['attention', 'week', 'hideCompleted'];

export type StepNode = { step: VisionStep; tasks: TaskItem[] };
export type GoalNode = { goal: Goal; steps: StepNode[] };

export const DREAM_KEY = 'dream';
export const goalKey = (id: number) => `g${id}`;
export const stepKey = (id: number) => `s${id}`;
export const taskKey = (id: number) => `t${id}`;

/** Today as yyyy-MM-dd in the user's own time zone (A-03). */
export function localIsoDate(date: Date = personNow()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** A-03: the coming Sunday (today when today is Sunday), as yyyy-MM-dd. */
export function weekEnd(today: string): string {
  const date = new Date(`${today}T00:00:00`);
  const daysToSunday = (7 - date.getDay()) % 7;
  date.setDate(date.getDate() + daysToSunday);
  return localIsoDate(date);
}

type Dated = { status: string; archived?: boolean };

/** BR-9: due before today and not Completed. Archived rows never count. */
export function isLate(date: string | null | undefined, record: Dated, today: string): boolean {
  return Boolean(date) && !record.archived && record.status !== 'COMPLETED' && (date as string) < today;
}

export function isBlocked(record: Dated): boolean {
  return !record.archived && record.status === 'BLOCKED';
}

/** A-03: due from today to the coming Sunday, and not finished. */
export function isDueThisWeek(date: string | null | undefined, record: Dated, today: string): boolean {
  return Boolean(date) && !record.archived && record.status !== 'COMPLETED'
    && (date as string) >= today && (date as string) <= weekEnd(today);
}

function byOrder<T extends { sortOrder?: number | null; id: number }>(a: T, b: T): number {
  return (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id;
}

/**
 * The dream's goals, each goal's steps and each step's tasks, in their saved
 * order (drag-and-drop): goals and tasks by sortOrder, steps by
 * sequenceNumber, id as a stable tie-break. Built once per render (NFR-47-01).
 */
export function indexPlan(dream: Dream, goals: Goal[], steps: VisionStep[], tasks: TaskItem[]) {
  const dreamGoals = goals.filter((goal) => goal.dreamId === dream.id).sort(byOrder);
  const stepsByGoal = new Map<number, VisionStep[]>();
  for (const step of steps) {
    const list = stepsByGoal.get(step.goalId) ?? [];
    list.push(step);
    stepsByGoal.set(step.goalId, list);
  }
  stepsByGoal.forEach((list) => list.sort((a, b) => a.sequenceNumber - b.sequenceNumber || a.id - b.id));
  const tasksByStep = new Map<number, TaskItem[]>();
  for (const task of tasks) {
    const list = tasksByStep.get(task.stepId) ?? [];
    list.push(task);
    tasksByStep.set(task.stepId, list);
  }
  tasksByStep.forEach((list) => list.sort(byOrder));
  return {
    dreamGoals,
    stepsOf: (goalId: number) => stepsByGoal.get(goalId) ?? [],
    tasksOf: (stepId: number) => tasksByStep.get(stepId) ?? [],
  };
}

export type PlanIndex = ReturnType<typeof indexPlan>;

export type TreeFilters = {
  /** The page's own priority and status filters ('' = none). */
  priority: string;
  status: string;
  quick: QuickFilter[];
  /** FR-47-03: Find in plan, on titles, codes and (V122, FR-122-08) owners. */
  find: string;
  today: string;
  /** V102.1: false leaves out what is hidden. */
  showHidden?: boolean;
};

type Filterable = { priority: string; status: string; title: string; code: string; owner?: string | null; archived?: boolean };

export function findMatches(record: { title: string; code: string; owner?: string | null }, find: string): boolean {
  const query = find.trim().toLowerCase();
  return query !== '' && [record.title, record.code, record.owner ?? ''].some((text) => text.toLowerCase().includes(query));
}

/** FR-47-04: every chosen quick filter must hold for the row itself. */
function quickMatches(record: Filterable, date: string | null | undefined, filters: TreeFilters): boolean {
  return filters.quick.every((filter) => {
    if (filter === 'attention') return isLate(date, record, filters.today) || isBlocked(record);
    if (filter === 'week') return isDueThisWeek(date, record, filters.today);
    return record.status !== 'COMPLETED';
  });
}

export function isFiltering(filters: TreeFilters): boolean {
  return Boolean(filters.priority || filters.status || filters.quick.length || filters.find.trim());
}

/**
 * What the Tree shows under its filters. Two kinds of filter, combined:
 *
 * - The page's priority and status filters keep their meaning: a row that
 *   matches brings its whole branch with it.
 * - Quick filters and Find are strict: a row shows when it matches itself, or
 *   when something under it does (its parents stay visible, FR-47-03/04).
 */
export function visibleTree(index: PlanIndex, filters: TreeFilters): GoalNode[] {
  const paging = Boolean(filters.priority || filters.status);
  const strict = filters.quick.length > 0 || filters.find.trim() !== '';
  const pageMatch = (record: Filterable) => (!filters.priority || record.priority === filters.priority)
    && (!filters.status || record.status === filters.status);
  const strictMatch = (record: Filterable, date: string | null | undefined) => !strict
    || (quickMatches(record, date, filters) && (filters.find.trim() === '' || findMatches(record, filters.find)));

  const offered = <T extends Hideable>(records: T[]) => (filters.showHidden === false ? records.filter(isInView) : records);
  const result: GoalNode[] = [];
  for (const goal of offered(index.dreamGoals)) {
    const goalInherited = !paging || pageMatch(goal);
    const stepNodes: StepNode[] = [];
    for (const step of offered(index.stepsOf(goal.id))) {
      const stepInherited = goalInherited || pageMatch(step);
      const shownTasks = offered(index.tasksOf(step.id))
        .filter((task) => (stepInherited || pageMatch(task)) && strictMatch(task, task.dueDate));
      if ((stepInherited && strictMatch(step, step.targetDate)) || shownTasks.length > 0) {
        stepNodes.push({ step, tasks: shownTasks });
      }
    }
    if ((goalInherited && strictMatch(goal, goal.targetDate)) || stepNodes.length > 0) {
      result.push({ goal, steps: stepNodes });
    }
  }
  return result;
}

/** The rows in reading order, folded branches left out: the keyboard walks this list. */
export function flattenRows(tree: GoalNode[], collapsed: Set<string>): RowInfo[] {
  const rows: RowInfo[] = [{ key: DREAM_KEY, kind: 'dream', level: 0, parentKey: null, collapsible: true }];
  if (collapsed.has(DREAM_KEY)) {
    return rows;
  }
  for (const { goal, steps } of tree) {
    const gKey = goalKey(goal.id);
    rows.push({ key: gKey, kind: 'goal', level: 1, parentKey: DREAM_KEY, collapsible: true });
    if (collapsed.has(gKey)) continue;
    for (const { step, tasks } of steps) {
      const sKey = stepKey(step.id);
      rows.push({ key: sKey, kind: 'step', level: 2, parentKey: gKey, collapsible: true });
      if (collapsed.has(sKey)) continue;
      for (const task of tasks) {
        rows.push({ key: taskKey(task.id), kind: 'task', level: 3, parentKey: sKey, collapsible: false });
      }
    }
  }
  return rows;
}

/** FR-47-03: the rows Find matched, in reading order. */
export function findMatchKeys(tree: GoalNode[], dream: Dream, find: string): string[] {
  if (!find.trim()) return [];
  const keys: string[] = findMatches(dream, find) ? [DREAM_KEY] : [];
  for (const { goal, steps } of tree) {
    if (findMatches(goal, find)) keys.push(goalKey(goal.id));
    for (const { step, tasks } of steps) {
      if (findMatches(step, find)) keys.push(stepKey(step.id));
      tasks.filter((task) => findMatches(task, find)).forEach((task) => keys.push(taskKey(task.id)));
    }
  }
  return keys;
}

/* ---------- FR-47-05, FR-47-06: what needs attention ---------- */

/** `tasks` counts the active tasks, so an empty plan is not called on track. */
export type Attention = { late: number; blocked: number; week: number; tasks: number };
const NONE: Attention = { late: 0, blocked: 0, week: 0, tasks: 0 };

/**
 * Late, blocked and due-this-week tasks under each step and goal and the whole
 * dream. Counted on active tasks (BR-9), whatever the filters show.
 */
export function attentionCounts(index: PlanIndex, today: string) {
  const byStep = new Map<number, Attention>();
  const byGoal = new Map<number, Attention>();
  const dream = { ...NONE };
  for (const goal of index.dreamGoals) {
    const goalTotal = { ...NONE };
    for (const step of index.stepsOf(goal.id)) {
      const stepTotal = { ...NONE };
      for (const task of index.tasksOf(step.id)) {
        if (task.archived) continue;
        stepTotal.tasks += 1;
        if (isLate(task.dueDate, task, today)) stepTotal.late += 1;
        if (isBlocked(task)) stepTotal.blocked += 1;
        if (isDueThisWeek(task.dueDate, task, today)) stepTotal.week += 1;
      }
      byStep.set(step.id, stepTotal);
      if (step.archived) continue;
      goalTotal.late += stepTotal.late;
      goalTotal.blocked += stepTotal.blocked;
      goalTotal.week += stepTotal.week;
      goalTotal.tasks += stepTotal.tasks;
    }
    byGoal.set(goal.id, goalTotal);
    if (goal.archived) continue;
    dream.late += goalTotal.late;
    dream.blocked += goalTotal.blocked;
    dream.week += goalTotal.week;
    dream.tasks += goalTotal.tasks;
  }
  return {
    dream,
    goal: (id: number) => byGoal.get(id) ?? NONE,
    step: (id: number) => byStep.get(id) ?? NONE,
  };
}

/** V122 (FR-122-01): what the plan holds, archived items left out with everything under them. */
export type PlanCounts = { goals: number; steps: number; tasks: number; done: number };

export function planCounts(index: PlanIndex): PlanCounts {
  const goals = index.dreamGoals.filter((goal) => !goal.archived);
  const steps = goals.flatMap((goal) => index.stepsOf(goal.id)).filter((step) => !step.archived);
  const tasks = steps.flatMap((step) => index.tasksOf(step.id)).filter((task) => !task.archived);
  return { goals: goals.length, steps: steps.length, tasks: tasks.length, done: tasks.filter((task) => task.status === 'COMPLETED').length };
}

/* ---------- FR-47-02: fold the whole Tree at once ---------- */

export type FoldChoice = 'expandAll' | 'collapseAll' | 'goalsOnly' | 'downToSteps';

/** The folded keys for a fold menu choice. */
export function foldKeys(choice: FoldChoice, index: PlanIndex): string[] {
  if (choice === 'expandAll') return [];
  if (choice === 'collapseAll') return [DREAM_KEY];
  if (choice === 'goalsOnly') return index.dreamGoals.map((goal) => goalKey(goal.id));
  return index.dreamGoals.flatMap((goal) => index.stepsOf(goal.id).map((step) => stepKey(step.id)));
}

/** V101 (FR-101-21): what is folded on the first visit to a dream. */
export function firstFold(index: PlanIndex): string[] {
  const tasks = index.dreamGoals.flatMap((goal) => index.stepsOf(goal.id)).flatMap((step) => index.tasksOf(step.id));
  return tasks.filter((task) => !task.archived).length > TASKS_ALL_OPEN ? foldKeys('downToSteps', index) : [];
}

/** FR-47-16 (`*`): unfolds a row and everything under it. */
export function expandUnder(key: string, collapsed: string[], index: PlanIndex): string[] {
  const under = new Set<string>([key]);
  if (key === DREAM_KEY) {
    index.dreamGoals.forEach((goal) => {
      under.add(goalKey(goal.id));
      index.stepsOf(goal.id).forEach((step) => under.add(stepKey(step.id)));
    });
  } else if (key.startsWith('g')) {
    index.stepsOf(Number(key.slice(1))).forEach((step) => under.add(stepKey(step.id)));
  }
  return collapsed.filter((item) => !under.has(item));
}

/* ---------- FR-47-10: paste a list ---------- */

const BULLET = /^\s*(?:[-*•·–—]|\d+[.)]|\[[ xX]?\])\s*/;

/** A-04: one item per line; bullets, numbers and blank lines are stripped. */
export function parseList(text: string): string[] {
  return text.split(/\r?\n/)
    .map((line) => line.replace(BULLET, '').trim())
    .filter((line) => line.length > 0);
}

/** V85 (FR-85-20): Show only this goal (or step) on a phone. */
export type TreeFocus = { kind: 'goal' | 'step'; id: number };

/** The tree with only the focused goal, or only the focused step under its goal; the whole tree without a focus. */
export function focusTree(tree: GoalNode[], focus: TreeFocus | null): GoalNode[] {
  if (!focus) return tree;
  if (focus.kind === 'goal') return tree.filter((node) => node.goal.id === focus.id);
  return tree
    .map((node) => ({ ...node, steps: node.steps.filter((child) => child.step.id === focus.id) }))
    .filter((node) => node.steps.length > 0);
}

/** V85 (FR-85-23): how many goals, steps and tasks a filtered tree shows. */
export function countShown(tree: GoalNode[]): number {
  return tree.reduce((sum, node) => sum + 1 + node.steps.reduce((inner, child) => inner + 1 + child.tasks.length, 0), 0);
}
