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
type Update = {
  title: string;
  /** The date the record has once `apply` is saved, for the message when it cannot be put back. */
  date: string | null | undefined;
  apply: () => Promise<unknown>;
  revert: () => Promise<unknown>;
};

/** The two dates of a goal or step; an empty one stays empty (FR-124-26). */
type Dates = { startDate: string | null | undefined; targetDate: string | null | undefined };

const plus = (date: string | null | undefined, days: number) => (date ? fromDay(toDay(date) + days) : date);
const shiftDates = (record: Pick<Goal, 'startDate' | 'targetDate'>, days: number): Dates => (
  { startDate: plus(record.startDate, days), targetDate: plus(record.targetDate, days) });
const hasDate = (record: Pick<Goal, 'startDate' | 'targetDate'>) => Boolean(record.startDate || record.targetDate);

/** Puts the saved updates back, newest first. One refusal does not stop the rest; the ones that stay moved are returned. */
async function putBack(applied: Update[]): Promise<Update[]> {
  const kept: Update[] = [];
  for (const update of [...applied].reverse()) {
    try {
      await update.revert();
    } catch {
      kept.push(update);
    }
  }
  return kept;
}

/** FR-124-27: what could not be put back, each with the date it has now. */
function keptText(kept: Update[]): string {
  const items = kept.map(({ title, date }) => (date ? tr('{title} (now {date})', { title, date: shortIsoDay(date) }) : title)).join(', ');
  return tr('These could not be put back: {items}.', { items });
}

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
 *
 * V124: the start date of a goal or step moves with its target date
 * (FR-124-26), and what cannot be put back is named (FR-124-27).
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
        date: dueDate,
        apply: () => updateTask(token, task.id, { ...before, startDate: startDate ?? undefined, dueDate }),
        revert: () => updateTask(token, task.id, before),
      };
    };
    const stepUpdate = (step: VisionStep, { startDate, targetDate }: Dates): Update => {
      const before = stepRequest(step);
      return {
        title: step.title,
        date: targetDate ?? startDate,
        apply: () => updateStep(token, step.id, { ...before, startDate: startDate ?? null, targetDate: targetDate ?? undefined }),
        revert: () => updateStep(token, step.id, before),
      };
    };
    const goalUpdate = (goal: Goal, { startDate, targetDate }: Dates): Update => {
      const before = goalRequest(goal);
      return {
        title: goal.title,
        date: targetDate ?? startDate,
        apply: () => updateGoal(token, goal.id, { ...before, startDate: startDate ?? null, targetDate: targetDate ?? undefined }),
        revert: () => updateGoal(token, goal.id, before),
      };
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
      updates = [stepUpdate(step, { startDate: step.startDate, targetDate: change.targetDate })];
      message = tr('Moved {title} to {date}.', { title: step.title, date: shortIsoDay(change.targetDate) });
    } else if (change.kind === 'goal') {
      const goal = goals.find((item) => item.id === change.id);
      if (!goal) return;
      updates = [goalUpdate(goal, { startDate: goal.startDate, targetDate: change.targetDate })];
      message = tr('Moved {title} to {date}.', { title: goal.title, date: shortIsoDay(change.targetDate) });
    } else {
      const dream = dreams.find((item) => item.id === change.id);
      if (!dream) return;
      const before = dreamRequest(dream);
      updates = [{
        title: dream.title,
        date: change.targetDate,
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
        const kept = await putBack(applied);
        if (applied.length) await reload();
        const reason = error instanceof Error ? error.message : tr('That date could not be saved.');
        if (kept.length) throw new Error(`${tr('{title} could not move: {reason}', { title: update.title, reason })} ${keptText(kept)}`);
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
            const kept = await putBack(applied);
            await reload();
            if (kept.length) showToast(applied.length > 1 ? keptText(kept) : tr('Could not undo the change.'));
          })().catch(() => showToast(tr('Could not undo the change.')));
        },
      },
    });
  }, [token, steps, tasks, goals, dreams, reload, showToast]);
}

type Builders = {
  taskUpdate: (task: TaskItem, startDate: string | null | undefined, dueDate: string) => Update;
  stepUpdate: (step: VisionStep, dates: Dates) => Update;
  goalUpdate: (goal: Goal, dates: Dates) => Update;
};

/**
 * FR-49-10: a step or goal moved by some days, and with `withChildren` its
 * steps and tasks too. Later moves go parent first and earlier moves child
 * first, so no child is ever saved outside its parent's new dates. Start and
 * target move together; an empty date stays empty (FR-124-26).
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
    parent = hasDate(step) ? build.stepUpdate(step, shiftDates(step, days)) : null;
    if (change.withChildren) children = plan.tasks.filter((task) => task.stepId === step.id && !task.archived).map(moveTask);
  } else {
    const goal = plan.goals.find((item) => item.id === change.id);
    if (!goal) return null;
    title = goal.title;
    parent = hasDate(goal) ? build.goalUpdate(goal, shiftDates(goal, days)) : null;
    if (change.withChildren) {
      const goalSteps = plan.steps.filter((step) => step.goalId === goal.id && !step.archived);
      children = [
        ...goalSteps.filter(hasDate).map((step) => build.stepUpdate(step, shiftDates(step, days))),
        ...plan.tasks.filter((task) => !task.archived && goalSteps.some((step) => step.id === task.stepId)).map(moveTask),
      ];
    }
  }
  const ordered = days > 0 ? [parent, ...children] : [...children.reverse(), parent];
  const updates = ordered.filter((update): update is Update => update !== null);
  if (updates.length === 0) throw new Error(tr('{title} has no date of its own to move.', { title }));
  const count = children.length;
  const amount = Math.abs(days);
  let message: string;
  if (count === 0) message = days > 0 ? tr('Moved {title} {days} day(s) later.', { title, days: amount }) : tr('Moved {title} {days} day(s) earlier.', { title, days: amount });
  else message = days > 0
    ? tr('Moved {title} and {count} item(s) under it {days} day(s) later.', { title, count, days: amount })
    : tr('Moved {title} and {count} item(s) under it {days} day(s) earlier.', { title, count, days: amount });
  return { updates, message };
}
