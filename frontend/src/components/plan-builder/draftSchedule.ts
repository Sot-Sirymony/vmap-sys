import type { DraftStep, PlanDraftContent, WeekLoad } from '../../types/vision';
import { updateStep, updateTask } from './draftCore';

/** Weeks, capacity and suggested dates in the draft (split from draftModel, V76). */

/** The Monday of a YYYY-MM-DD date's week, as YYYY-MM-DD. */
export function weekStart(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year, month - 1, day));
  value.setUTCDate(value.getUTCDate() - ((value.getUTCDay() + 6) % 7));
  return value.toISOString().slice(0, 10);
}

function addDays(date: string, days: number) {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(Date.UTC(year, month - 1, day + days));
  return value.toISOString().slice(0, 10);
}

/** New work in the draft with hours and a date: tasks, and new steps that have no tasks. */
function draftWork(content: PlanDraftContent) {
  const work: { goalKey: string; stepKey: string; taskKey?: string; date: string; hours: number; latest?: string | null }[] = [];
  for (const goal of content.goals) {
    for (const step of goal.steps) {
      for (const task of step.tasks) {
        if (task.dueDate && task.estimatedHours) {
          work.push({ goalKey: goal.key, stepKey: step.key, taskKey: task.key, date: task.dueDate, hours: task.estimatedHours,
            latest: step.targetDate });
        }
      }
      if (step.existingId == null && step.tasks.length === 0 && step.targetDate && step.estimatedHours) {
        work.push({ goalKey: goal.key, stepKey: step.key, date: step.targetDate, hours: step.estimatedHours, latest: goal.targetDate });
      }
    }
  }
  return work;
}

/** PB-FR-16: hours per week, saved plan plus draft, for weeks over the participant's hours. */
export function overloadedWeeks(content: PlanDraftContent, planned: WeekLoad[], hoursPerWeek?: number | null) {
  if (!hoursPerWeek) {
    return [];
  }
  const totals = new Map<string, { saved: number; draft: number }>();
  for (const week of planned) {
    totals.set(week.weekStart, { saved: Number(week.hours), draft: 0 });
  }
  for (const item of draftWork(content)) {
    const key = weekStart(item.date);
    const entry = totals.get(key) ?? { saved: 0, draft: 0 };
    entry.draft += item.hours;
    totals.set(key, entry);
  }
  return [...totals.entries()]
    .filter(([, value]) => value.draft > 0 && value.saved + value.draft > hoursPerWeek)
    .map(([week, value]) => ({ weekStart: week, saved: value.saved, draft: value.draft, total: value.saved + value.draft }))
    .sort((left, right) => left.weekStart.localeCompare(right.weekStart));
}

/** Total hours per week, saved plan plus draft. */
function weekLoads(content: PlanDraftContent, planned: WeekLoad[]) {
  const load = new Map<string, number>();
  for (const week of planned) {
    load.set(week.weekStart, Number(week.hours));
  }
  for (const item of draftWork(content)) {
    const key = weekStart(item.date);
    load.set(key, (load.get(key) ?? 0) + item.hours);
  }
  return load;
}

/**
 * PB-FR-16: move new work out of weeks that are over the participant's hours,
 * a week at a time, latest-due first, never past its step's or goal's date.
 * Saved work is never moved. Returns the new draft and how many items moved.
 */
export function spreadDates(content: PlanDraftContent, planned: WeekLoad[], hoursPerWeek: number) {
  let next = content;
  let moved = 0;
  for (let round = 0; round < 200; round++) {
    // Only into a week that still has room for it, so nothing is pushed on and on.
    const load = weekLoads(next, planned);
    let candidate: (ReturnType<typeof draftWork>[number] & { later: string }) | undefined;
    for (const week of overloadedWeeks(next, planned, hoursPerWeek)) {
      candidate = draftWork(next)
        .filter((item) => weekStart(item.date) === week.weekStart)
        .map((item) => ({ ...item, later: addDays(item.date, 7) }))
        .filter((item) => !item.latest || item.later <= item.latest)
        .filter((item) => (load.get(weekStart(item.later)) ?? 0) + item.hours <= hoursPerWeek)
        .sort((left, right) => right.date.localeCompare(left.date))[0];
      if (candidate) {
        break;
      }
    }
    if (!candidate) {
      break;
    }
    next = candidate.taskKey
      ? updateTask(next, candidate.goalKey, candidate.stepKey, candidate.taskKey, { dueDate: candidate.later })
      : updateStep(next, candidate.goalKey, candidate.stepKey, { targetDate: candidate.later });
    moved++;
  }
  return { content: next, moved };
}

/**
 * V53 (FR-53-14, AC-53-10): fills the dates new steps and tasks still lack,
 * spread evenly from today to their goal's date (or the dream's, or three
 * months on), never before the step they wait for, and tasks inside their
 * step's date. Only empty dates are filled; nothing is saved until Add plan.
 */
export function suggestDates(content: PlanDraftContent, dreamDate: string | null | undefined, today: string): { content: PlanDraftContent; filled: number } {
  let filled = 0;
  const latestOf = (date: string, other: string) => (date.localeCompare(other) < 0 ? other : date);
  const spread = (start: string, end: string, index: number, count: number) => {
    const from = new Date(`${start}T00:00:00Z`).getTime();
    const to = new Date(`${end}T00:00:00Z`).getTime();
    const day = Math.max(0, Math.round(((to - from) / 86_400_000) * ((index + 1) / (count + 1))));
    return addDays(start, Math.max(1, day));
  };
  const fallback = addDays(today, 90);
  const goals = content.goals.map((goal) => {
    const end = latestOf(goal.targetDate ?? dreamDate ?? fallback, addDays(today, 1));
    const fresh = goal.steps.filter((step) => step.existingId == null);
    const dated = new Map<string, string>();
    goal.steps.forEach((step) => step.targetDate && dated.set(step.key, step.targetDate));
    // V76 (FR-76-03): the step waited for may come later in the list, so it gets its date first.
    const fill = new Map<string, DraftStep>();
    const place = (step: DraftStep, waiting: string[]): DraftStep => {
      if (step.existingId != null || step.targetDate) {
        return step;
      }
      const done = fill.get(step.key);
      if (done) {
        return done;
      }
      const before = goal.steps.find((item) => item.key === step.startsAfterKey);
      if (before && !waiting.includes(before.key)) {
        place(before, [...waiting, step.key]);
      }
      let date = spread(today, end, fresh.indexOf(step), fresh.length);
      const waitFor = step.startsAfterKey ? dated.get(step.startsAfterKey) : undefined;
      if (waitFor && date.localeCompare(waitFor) < 0) {
        date = waitFor.localeCompare(end) < 0 ? waitFor : end;
      }
      dated.set(step.key, date);
      filled += 1;
      const placed = { ...step, targetDate: date };
      fill.set(step.key, placed);
      return placed;
    };
    const steps = goal.steps.map((step) => place(step, []));
    return {
      ...goal,
      steps: steps.map((step) => {
        const stepEnd = latestOf(step.targetDate ?? end, addDays(today, 1));
        const undated = step.tasks.filter((task) => !task.dueDate);
        if (undated.length === 0) {
          return step;
        }
        return {
          ...step,
          tasks: step.tasks.map((task) => {
            if (task.dueDate) {
              return task;
            }
            filled += 1;
            return { ...task, dueDate: spread(today, stepEnd, undated.indexOf(task), undated.length) };
          }),
        };
      }),
    };
  });
  return { content: { ...content, goals }, filled };
}

/** V53 (FR-53-14): new steps and tasks that still have no date, in plan order. */
export function undatedItems(content: PlanDraftContent) {
  const items: { key: string; goalKey: string; stepKey: string; kind: 'STEP' | 'TASK'; title: string }[] = [];
  for (const goal of content.goals) {
    for (const step of goal.steps) {
      if (step.existingId == null && !step.targetDate) {
        items.push({ key: step.key, goalKey: goal.key, stepKey: step.key, kind: 'STEP', title: step.title });
      }
      for (const task of step.tasks) {
        if (!task.dueDate) {
          items.push({ key: task.key, goalKey: goal.key, stepKey: step.key, kind: 'TASK', title: task.title });
        }
      }
    }
  }
  return items;
}
