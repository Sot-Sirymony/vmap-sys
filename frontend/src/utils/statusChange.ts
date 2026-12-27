import { getGoal, updateGoalStatus } from '../api/goalApi';
import { getStep, updateStepStatus } from '../api/stepApi';
import { getTask, updateTask, updateTaskStatus } from '../api/taskApi';
import type { Goal, TaskItem, VisionStep, WorkStatus } from '../types/vision';
import { goalRequest, stepRequest, taskRequest } from './entityRequests';

/** A step and goal that finishing something under them may have completed too, as they were before it. */
export type ParentsBefore = { step?: VisionStep | null; goal?: Goal | null };

/** What Undo puts back on a task. */
export type TaskBefore = Pick<TaskItem, 'id' | 'status' | 'progressPercent' | 'blockerReason'>;

/** One change of status: the record before it, and as the server answered it. */
export type StatusChange =
  | { kind: 'TASK'; before: TaskBefore; after: TaskItem; parents?: ParentsBefore }
  | { kind: 'STEP'; before: VisionStep; after: VisionStep; parents?: ParentsBefore }
  | { kind: 'GOAL'; before: Goal; after: Goal };

/** Thrown when the record is no longer as the change left it, so nothing was undone (FR-100-22). */
export class ChangedElsewhere extends Error {}

// What a person can change. Not updatedAt or the place in a list: those also move when another record is changed.
const taskState = (task: TaskItem) => ({ ...taskRequest(task), archived: task.archived, plannedWeek: task.plannedWeek });
const stepState = (step: VisionStep) => ({ ...stepRequest(step), sequenceNumber: 0, archived: step.archived });
const goalState = (goal: Goal) => ({ ...goalRequest(goal), archived: goal.archived });

/** The server leaves out what is empty in one answer and may say null in another. */
const text = (state: object) => JSON.stringify(Object.entries(state).map(([key, value]) => [key, value ?? null]));

function requireSame(now: object, after: object) {
  if (text(now) !== text(after)) throw new ChangedElsewhere();
}

const sameNumber = (one?: number, other?: number) => Number(one ?? 0) === Number(other ?? 0);

async function undoTask(token: string, before: TaskBefore, after: TaskItem) {
  const now = await getTask(token, before.id);
  requireSame(taskState(now), taskState(after));
  // The status alone also works for an older task without a due date, which a full save refuses.
  if (sameNumber(now.progressPercent, before.progressPercent) && (now.blockerReason ?? '') === (before.blockerReason ?? '')) {
    await updateTaskStatus(token, before.id, before.status);
    return;
  }
  await updateTask(token, before.id, {
    ...taskRequest(now), status: before.status, progressPercent: before.progressPercent, blockerReason: before.blockerReason,
  });
}

/** Completed by the change, or already In progress again because Undo reopened what is under it. */
const mustGoBack = (before: WorkStatus, now: WorkStatus) => before !== 'COMPLETED' && before !== now && (now === 'COMPLETED' || now === 'IN_PROGRESS');

/** Finishing the last task completes its step, and the last step its goal (rule 11). Undo opens them again. */
async function undoParents(token: string, { step, goal }: ParentsBefore) {
  if (step && mustGoBack(step.status, (await getStep(token, step.id)).status)) {
    await updateStepStatus(token, step.id, step.status);
  }
  if (goal && mustGoBack(goal.status, (await getGoal(token, goal.id)).status)) {
    await updateGoalStatus(token, goal.id, goal.status);
  }
}

/** The step and goal above it, read only when it is about to be completed. Without them Undo still puts the record itself back. */
async function readParents(token: string, kind: 'TASK' | 'STEP', before: TaskItem | VisionStep): Promise<ParentsBefore | undefined> {
  try {
    const step = 'stepId' in before ? await getStep(token, before.stepId) : before;
    return { step: kind === 'TASK' ? step : null, goal: await getGoal(token, step.goalId) };
  } catch {
    return undefined;
  }
}

/** For the places that do not hold the whole plan (Dashboard, Today, This week): the record as it is, or null when it cannot be read. */
export async function readRecord(token: string, kind: 'TASK' | 'STEP', id: number): Promise<TaskItem | VisionStep | null> {
  try {
    return (await (kind === 'TASK' ? getTask(token, id) : getStep(token, id))) ?? null;
  } catch {
    return null;
  }
}

/** Puts together what readRecord gave before and after a change. */
export function changeBetween(kind: 'TASK' | 'STEP', before: TaskItem | VisionStep | null, after: TaskItem | VisionStep | null, parents?: ParentsBefore): StatusChange | null {
  if (!before || !after) return null;
  return kind === 'TASK'
    ? { kind, before: before as TaskItem, after: { ...before, ...after } as TaskItem, parents }
    : { kind, before: before as VisionStep, after: { ...before, ...after } as VisionStep, parents };
}

/**
 * Changes a status in such a place, and answers what Undo needs. The change
 * itself never depends on that: null means it was made, but has no Undo.
 */
export async function changeStatus(token: string, kind: 'TASK' | 'STEP', id: number, next: WorkStatus): Promise<StatusChange | null> {
  const before = await readRecord(token, kind, id);
  const parents = before && next === 'COMPLETED' ? await readParents(token, kind, before) : undefined;
  const after = await (kind === 'TASK' ? updateTaskStatus(token, id, next) : updateStepStatus(token, id, next));
  return changeBetween(kind, before, { ...after, status: next }, parents);
}

/**
 * V100 (FR-100-21, FR-100-22): puts back the status, the progress and the
 * reason for being blocked, through the normal endpoints. Rejects with
 * ChangedElsewhere, and changes nothing, when the record was changed since.
 */
export async function undoStatusChange(token: string, change: StatusChange): Promise<void> {
  if (change.kind === 'GOAL') {
    requireSame(goalState(await getGoal(token, change.before.id)), goalState(change.after));
    await updateGoalStatus(token, change.before.id, change.before.status);
    return;
  }
  if (change.kind === 'STEP') {
    requireSame(stepState(await getStep(token, change.before.id)), stepState(change.after));
    await updateStepStatus(token, change.before.id, change.before.status);
  } else {
    await undoTask(token, change.before, change.after);
  }
  if (change.after.status === 'COMPLETED' && change.parents) await undoParents(token, change.parents);
}
