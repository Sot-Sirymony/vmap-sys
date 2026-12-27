import type { Dream, Goal, TaskItem, VisionStep } from '../types/vision';
import type { MoveKind } from '../api/dateMoveApi';
import { addDaysIso, daysBetween } from '../components/today/todayModel';
import { isInView } from './visibility';

/** V112 (FR-112-22, FR-112-23): what has no date, under its dream and goal, each with a suggested date. */
export type Suggestion = {
  date: string;
  reason: { kind: 'last-under'; date: string }
    | { kind: 'between'; before: string; beforeDate: string; after: string | null; afterDate: string }
    | { kind: 'parent-end'; parent: 'dream' | 'goal'; date: string };
};

export type UndatedItem = {
  key: string; kind: Exclude<MoveKind, 'TASK'>; id: number; code: string; title: string; suggestion?: Suggestion;
};

export type UndatedGoal = { id: number; title: string; end: string | null; items: UndatedItem[] };
export type UndatedDream = { id: number; title: string; end: string | null; items: UndatedItem[]; goals: UndatedGoal[] };

type Ordered = { id: number; title: string; targetDate?: string | null; sortOrder?: number | null };

function byOrder(a: Ordered, b: Ordered) {
  return (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id;
}

const latest = (dates: (string | null | undefined)[]) =>
  dates.filter((date): date is string => Boolean(date)).sort((a, b) => a.localeCompare(b)).at(-1);

/** The first rule that fits: the last work under it; the middle of its neighbours; the end of its parent. */
function suggest(
  today: string, under: string | undefined, siblings: Ordered[], index: number,
  parent: { kind: 'dream' | 'goal'; end: string | null | undefined } | null,
): Suggestion | undefined {
  if (under && under >= today) return { date: under, reason: { kind: 'last-under', date: under } };
  const before = siblings.slice(0, index).reverse().find((item) => item.targetDate);
  const next = siblings.slice(index + 1).find((item) => item.targetDate);
  const afterDate = next?.targetDate ?? parent?.end ?? undefined;
  if (before?.targetDate && afterDate && afterDate >= before.targetDate) {
    const date = addDaysIso(before.targetDate, Math.floor(daysBetween(before.targetDate, afterDate) / 2));
    if (date >= today) {
      return { date, reason: { kind: 'between', before: before.title, beforeDate: before.targetDate, after: next?.title ?? null, afterDate } };
    }
  }
  if (parent?.end && parent.end >= today) return { date: parent.end, reason: { kind: 'parent-end', parent: parent.kind, date: parent.end } };
  return undefined;
}

export function undatedPlan(
  plan: { dreams: Dream[]; goals: Goal[]; steps: VisionStep[]; tasks: TaskItem[] }, today: string, hidden: ReadonlySet<string>,
): UndatedDream[] {
  const live = <T extends { archived: boolean; hidden?: boolean; hiddenBy?: unknown }>(records: T[]) =>
    records.filter((record) => !record.archived && isInView(record as never));
  const tasks = live(plan.tasks);
  const steps = live(plan.steps);
  const goals = live(plan.goals);
  const dreams = live(plan.dreams).filter((dream) => dream.status !== 'COMPLETED' && dream.status !== 'PAUSED').sort(byOrder);

  const open = (record: { targetDate?: string | null; status: string }, key: string) =>
    !record.targetDate && record.status !== 'COMPLETED' && !hidden.has(key);

  return dreams.map((dream) => {
    const dreamGoals = goals.filter((goal) => goal.dreamId === dream.id).sort(byOrder);
    const stepsOf = (goalId: number) => steps.filter((step) => step.goalId === goalId)
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber || a.id - b.id);
    const tasksOf = (stepId: number) => tasks.filter((task) => task.stepId === stepId);
    const stepLatest = (step: VisionStep) => latest([step.targetDate, ...tasksOf(step.id).map((task) => task.dueDate)]);
    const goalLatest = (goal: Goal) => latest(stepsOf(goal.id).map(stepLatest));

    const own: UndatedItem[] = [];
    if (open(dream, `DREAM-${dream.id}`)) {
      const suggestion = suggest(today, latest(dreamGoals.map((goal) => goal.targetDate ?? goalLatest(goal))), [], 0, null);
      own.push({ key: `DREAM-${dream.id}`, kind: 'DREAM', id: dream.id, code: dream.code, title: dream.title, suggestion });
    }
    const grouped = dreamGoals.map((goal, goalIndex): UndatedGoal => {
      const items: UndatedItem[] = [];
      if (goal.status !== 'COMPLETED' && open(goal, `GOAL-${goal.id}`)) {
        const suggestion = suggest(today, goalLatest(goal), dreamGoals, goalIndex, { kind: 'dream', end: dream.targetDate });
        items.push({ key: `GOAL-${goal.id}`, kind: 'GOAL', id: goal.id, code: goal.code, title: goal.title, suggestion });
      }
      const goalSteps = stepsOf(goal.id);
      goalSteps.forEach((step, index) => {
        if (!open(step, `STEP-${step.id}`)) return;
        const suggestion = suggest(today, latest(tasksOf(step.id).map((task) => task.dueDate)), goalSteps, index,
          { kind: 'goal', end: goal.targetDate });
        items.push({ key: `STEP-${step.id}`, kind: 'STEP', id: step.id, code: step.code, title: step.title, suggestion });
      });
      return { id: goal.id, title: goal.title, end: goal.targetDate ?? null, items };
    }).filter((goal) => goal.items.length > 0);
    return { id: dream.id, title: dream.title, end: dream.targetDate ?? null, items: own, goals: grouped };
  }).filter((dream) => dream.items.length > 0 || dream.goals.length > 0);
}
