import { getDailyPlan, saveDailyFocus } from '../../api/dailyPlanApi';
import { inViewOnly } from '../../utils/visibility';
import { listGoals } from '../../api/goalApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import type { Goal, TaskItem, VisionStep } from '../../types/vision';
import { localDateIso } from '../../utils/localDate';
import { FOCUS_LIMIT } from './PlanMyDayDialog';

const OPEN = (status: string) => status !== 'COMPLETED' && status !== 'PAUSED';

/**
 * V71 (FR-71-06): the plan's first open task. Earliest due date first; on the
 * same date, plan order (goal order, then step sequence, then task order).
 * Null when the dream has no open task (FR-71-08).
 */
export function firstOpenTask(dreamId: number, goals: Goal[], steps: VisionStep[], tasks: TaskItem[]): TaskItem | null {
  const goalOrder = new Map(goals.filter((goal) => goal.dreamId === dreamId && !goal.archived)
    .map((goal) => [goal.id, goal.sortOrder ?? goal.id]));
  const stepById = new Map(steps.filter((step) => goalOrder.has(step.goalId) && !step.archived).map((step) => [step.id, step]));
  const order = (task: TaskItem): [string, number, number, number] => {
    const step = stepById.get(task.stepId)!;
    return [task.dueDate || '9999-12-31', goalOrder.get(step.goalId) ?? 0, step.sequenceNumber ?? 0, task.sortOrder ?? task.id];
  };
  const open = tasks.filter((task) => !task.archived && OPEN(task.status) && stepById.has(task.stepId));
  open.sort((a, b) => {
    const [ad, ag, as, at] = order(a);
    const [bd, bg, bs, bt] = order(b);
    return ad.localeCompare(bd) || ag - bg || as - bs || at - bt;
  });
  return open[0] ?? null;
}

export async function findFirstOpenTask(token: string, dreamId: number): Promise<TaskItem | null> {
  const [goals, steps, tasks] = await Promise.all([listGoals(token), listSteps(token), listTasks(token)]);
  return firstOpenTask(dreamId, inViewOnly(goals), inViewOnly(steps), inViewOnly(tasks));
}

/** What putting a task on Today did. */
export type OnToday = 'added' | 'already' | 'full';

/**
 * V71 (FR-71-06, FR-71-07, BR-71-06): adds the task to today's Focus when
 * there is room. A full Focus is left alone; Today then asks which to replace.
 */
export async function putTaskOnToday(token: string, task: Pick<TaskItem, 'id'>, date = localDateIso()): Promise<OnToday> {
  const plan = await getDailyPlan(token, date);
  const focus = plan.groups?.focus ?? [];
  if (focus.some((item) => item.kind === 'TASK' && item.id === task.id)) return 'already';
  if (focus.length >= FOCUS_LIMIT) return 'full';
  await saveDailyFocus(token, date, [...focus, { kind: 'TASK', id: task.id }]);
  return 'added';
}

/** The Today link that highlights the task, or asks to replace one when Focus is full. */
export function todayLink(taskId: number, result: OnToday): string {
  return result === 'full' ? `/today?focusAdd=${taskId}` : `/today?highlight=TASK-${taskId}`;
}
