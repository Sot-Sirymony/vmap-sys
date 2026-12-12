import { useCallback } from 'react';
import { updateDream } from '../api/dreamApi';
import { updateGoal } from '../api/goalApi';
import { updateStep } from '../api/stepApi';
import { updateTask } from '../api/taskApi';
import { shortIsoDay } from '../components/vision-map/timeline/timelineText';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import type { Dream, Goal, TaskItem, VisionStep } from '../types/vision';
import { dreamRequest, goalRequest, stepRequest, taskRequest } from '../utils/entityRequests';
import { fromDay, toDay } from '../utils/timeline';

/**
 * A new date (or dates) for one record, from a drag, the keyboard, the
 * undated banner or a Date problems fix. V49 (FR-49-10): `shift` moves a step
 * or goal by some days, with or without everything under it.
 */
export type DateChange =
  | { kind: 'task'; id: number; startDate: string | null; dueDate: string }
  | { kind: 'step' | 'goal' | 'dream'; id: number; targetDate: string }
  | { kind: 'shift'; target: 'step' | 'goal'; id: number; days: number; withChildren: boolean };

/** How long the Undo offer stays (TL-FR-41). */
const UNDO_MS = 10_000;

/** One record's update: what to send, and what puts it back. */
type Update = { title: string; apply: () => Promise<unknown>; revert: () => Promise<unknown> };

const plus = (date: string | null | undefined, days: number) => (date ? fromDay(toDay(date) + days) : date);

/**
 * V16 (TL-FR-39 to TL-FR-41): saves a date change from the timeline through
 * the same update endpoints as the forms, so BR-40, FR-64 and every other rule
 * still apply. A refused change throws with the server's message, so the bar
 * can snap back and say why. A saved one offers Undo for ten seconds.
 *
 * V49: dreams and goals too (FR-49-07, FR-49-08); a step or goal moved whole
 * with its children is all or nothing (R-01): when one update is refused, the
 * ones already saved are put back, and the reason names the record. Dates in
 * the messages are in the user's language (FR-49-11).
 */
export function useTimelineReschedule(
  token: string | null | undefined,
  steps: VisionStep[],
  tasks: TaskItem[],
  reload: () => Promise<void> | void,
  more: { goals?: Goal[]; dreams?: Dream[] } = {},
) {
  const { showToast } = useToast();
  const { goals = [], dreams = [] } = more;

  return useCallback(async (change: DateChange) => {
    if (!token) return;
    const taskUpdate = (task: TaskItem, startDate: string | null | undefined, dueDate: string): Update => {
      const before = taskRequest(task);
      return {
        title: task.title,
        apply: () => updateTask(token, task.id, { ...before, startDate: startDate ?? undefined, dueDate }),
        revert: () => updateTask(token, task.id, before),
      };
    };
    const stepUpdate = (step: VisionStep, targetDate: string | null | undefined): Update => {
      const before = stepRequest(step);
      return { title: step.title, apply: () => updateStep(token, step.id, { ...before, targetDate: targetDate ?? undefined }), revert: () => updateStep(token, step.id, before) };
    };
    const goalUpdate = (goal: Goal, targetDate: string | null | undefined): Update => {
      const before = goalRequest(goal);
      return { title: goal.title, apply: () => updateGoal(token, goal.id, { ...before, targetDate: targetDate ?? undefined }), revert: () => updateGoal(token, goal.id, before) };
    };

    let updates: Update[] = [];
    let message = '';
    if (change.kind === 'shift') {
      const shifted = shiftUpdates(change, { steps, tasks, goals }, { taskUpdate, stepUpdate, goalUpdate });
      if (!shifted) return;
      updates = shifted.updates;
      message = shifted.message;
    } else if (change.kind === 'task') {
      const task = tasks.find((item) => item.id === change.id);
      if (!task) return;
      updates = [taskUpdate(task, change.startDate, change.dueDate)];
      message = tr('Moved {title} to {date}.', { title: task.title, date: shortIsoDay(change.dueDate) });
    } else if (change.kind === 'step') {
      const step = steps.find((item) => item.id === change.id);
      if (!step) return;
      updates = [stepUpdate(step, change.targetDate)];
      message = tr('Moved {title} to {date}.', { title: step.title, date: shortIsoDay(change.targetDate) });
    } else if (change.kind === 'goal') {
      const goal = goals.find((item) => item.id === change.id);
      if (!goal) return;
      updates = [goalUpdate(goal, change.targetDate)];
      message = tr('Moved {title} to {date}.', { title: goal.title, date: shortIsoDay(change.targetDate) });
    } else {
      const dream = dreams.find((item) => item.id === change.id);
      if (!dream) return;
      const before = dreamRequest(dream);
      updates = [{
        title: dream.title,
        apply: () => updateDream(token, dream.id, { ...before, targetDate: change.targetDate }),
        revert: () => updateDream(token, dream.id, before),
      }];
      message = tr('Moved {title} to {date}.', { title: dream.title, date: shortIsoDay(change.targetDate) });
    }

    const applied: Update[] = [];
    for (const update of updates) {
      try {
        await update.apply();
        applied.push(update);
      } catch (error) {
        // R-01: nothing half done. Put back what was saved, newest first, then say which one and why.
        for (const done of [...applied].reverse()) {
          await done.revert().catch(() => undefined);
        }
        if (applied.length) await reload();
        const reason = error instanceof Error ? error.message : tr('That date could not be saved.');
        throw new Error(updates.length > 1
          ? tr('{title} could not move: {reason} Nothing was changed.', { title: update.title, reason })
          : reason);
      }
    }
    await reload();
    showToast(message, {
      duration: UNDO_MS,
      action: {
        label: tr('Undo'),
        onClick: () => {
          void (async () => {
            for (const done of [...applied].reverse()) await done.revert();
          })().then(() => reload()).catch(() => showToast(tr('Could not undo the change.')));
        },
      },
    });
  }, [token, steps, tasks, goals, dreams, reload, showToast]);
}

type Builders = {
  taskUpdate: (task: TaskItem, startDate: string | null | undefined, dueDate: string) => Update;
  stepUpdate: (step: VisionStep, targetDate: string | null | undefined) => Update;
  goalUpdate: (goal: Goal, targetDate: string | null | undefined) => Update;
};

/**
 * FR-49-10: a step or goal moved by some days, and with `withChildren` its
 * steps and tasks too. Later moves go parent first and earlier moves child
 * first, so no child is ever saved outside its parent's new dates. A record
 * with no date of its own keeps none.
 */
function shiftUpdates(
  change: Extract<DateChange, { kind: 'shift' }>,
  plan: { steps: VisionStep[]; tasks: TaskItem[]; goals: Goal[] },
  build: Builders,
) {
  const { days } = change;
  const moveTask = (task: TaskItem) => build.taskUpdate(task, plus(task.startDate, days), plus(task.dueDate, days) as string);
  let parent: Update | null;
  let children: Update[] = [];
  let title: string;
  if (change.target === 'step') {
    const step = plan.steps.find((item) => item.id === change.id);
    if (!step) return null;
    title = step.title;
    parent = step.targetDate || !change.withChildren ? build.stepUpdate(step, plus(step.targetDate, days)) : null;
    if (change.withChildren) children = plan.tasks.filter((task) => task.stepId === step.id && !task.archived).map(moveTask);
  } else {
    const goal = plan.goals.find((item) => item.id === change.id);
    if (!goal) return null;
    title = goal.title;
    parent = goal.targetDate || !change.withChildren ? build.goalUpdate(goal, plus(goal.targetDate, days)) : null;
    if (change.withChildren) {
      const goalSteps = plan.steps.filter((step) => step.goalId === goal.id && !step.archived);
      children = [
        ...goalSteps.filter((step) => step.targetDate).map((step) => build.stepUpdate(step, plus(step.targetDate, days))),
        ...plan.tasks.filter((task) => !task.archived && goalSteps.some((step) => step.id === task.stepId)).map(moveTask),
      ];
    }
  }
  const ordered = days > 0 ? [parent, ...children] : [...children.reverse(), parent];
  const updates = ordered.filter((update): update is Update => update !== null);
  const count = children.length;
  const amount = Math.abs(days);
  let message: string;
  if (count === 0) message = days > 0 ? tr('Moved {title} {days} day(s) later.', { title, days: amount }) : tr('Moved {title} {days} day(s) earlier.', { title, days: amount });
  else message = days > 0
    ? tr('Moved {title} and {count} item(s) under it {days} day(s) later.', { title, count, days: amount })
    : tr('Moved {title} and {count} item(s) under it {days} day(s) earlier.', { title, count, days: amount });
  return { updates, message };
}
