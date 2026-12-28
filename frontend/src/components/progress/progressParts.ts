import type { Dream, Goal, TaskItem, VisionStep } from '../../types/vision';
import { isInView } from '../../utils/visibility';
import { byPlanOrder } from '../move/moveTargets';
import { byStepOrder } from '../../utils/taskOrder';

/** What can have a percentage worked out from what is under it. */
export type ParentKind = 'dream' | 'goal' | 'step';
export type ChildKind = 'goal' | 'step' | 'task';

export type ProgressPart = {
  kind: ChildKind;
  id: number;
  title: string;
  value: number;
  /** Its own percentage was typed, although it has something under it. */
  typed: boolean;
  /** Nothing stands under it yet, so its own number counts. Never for a task. */
  empty: boolean;
  hidden: boolean;
};

export type ProgressExplained = {
  kind: ParentKind;
  id: number;
  title: string;
  /** The percentage shown. */
  value: number;
  /** A typed percentage stands in place of the worked-out one. */
  typed: boolean;
  /** The plain average of the parts, as the server keeps it: two decimals. */
  workedOut: number;
  parts: ProgressPart[];
};

export type ProgressPlan = { goals: Goal[]; steps: VisionStep[]; tasks: TaskItem[] };

const twoDecimals = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** A percentage as it is, with at most two decimals: "33.33", "50". */
export const exactPercent = (value: number) => String(twoDecimals(value));

function partsOf(kind: ParentKind, id: number, { goals, steps, tasks }: ProgressPlan): ProgressPart[] {
  const part = (child: ChildKind, record: Goal | VisionStep | TaskItem, below: number, typed = false): ProgressPart => ({
    kind: child, id: record.id, title: record.title, value: twoDecimals(Number(record.progressPercent)),
    typed: typed && below > 0, empty: child !== 'task' && below === 0, hidden: !isInView(record),
  });
  if (kind === 'dream') {
    return goals.filter((goal) => goal.dreamId === id && !goal.archived).sort(byStepOrder)
      .map((goal) => part('goal', goal, steps.filter((step) => step.goalId === goal.id && !step.archived).length, goal.progressCustom));
  }
  if (kind === 'goal') {
    return steps.filter((step) => step.goalId === id && !step.archived).sort(byPlanOrder)
      .map((step) => part('step', step, tasks.filter((task) => task.stepId === step.id && !task.archived).length, step.progressCustom));
  }
  return tasks.filter((task) => task.stepId === id && !task.archived).sort(byStepOrder).map((task) => part('task', task, 0));
}

/**
 * V115 (FR-115-25 to FR-115-30): where a percentage comes from. Every child that is not archived counts the same
 * (BR-115-4), hidden ones too. Null when nothing stands under the record: its percentage is then only typed.
 */
export function explainProgress(kind: ParentKind, record: Dream | Goal | VisionStep, plan: ProgressPlan): ProgressExplained | null {
  const parts = partsOf(kind, record.id, plan);
  if (parts.length === 0) return null;
  const workedOut = twoDecimals(parts.reduce((sum, part) => sum + part.value, 0) / parts.length);
  const typed = Boolean(record.progressCustom);
  return { kind, id: record.id, title: record.title, typed, workedOut, parts, value: typed ? twoDecimals(Number(record.progressPercent ?? 0)) : workedOut };
}
