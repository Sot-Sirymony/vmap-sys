import type { Dream, Goal, TaskItem, VisionStep } from '../../../types/vision';
import { isInView, type Hideable } from '../../../utils/visibility';
import { indexPlan } from '../tree/treeModel';

/** V128 (BRD 128.0.0): what the Roadmap draws, and in which order. Nothing here changes a business rule. */

export type RoadmapStep = {
  step: VisionStep;
  tasks: TaskItem[];
  /** FR-128-06: the step this one starts after, when it is still in the plan. */
  after?: VisionStep;
};

export type RoadmapGoal = { goal: Goal; steps: RoadmapStep[] };

export type Roadmap = {
  goals: RoadmapGoal[];
  /** FR-128-09: the one step to do next, or null. */
  nextStepId: number | null;
  /** FR-128-12: how many goals, steps and tasks of this dream are left out because they are hidden. */
  hidden: number;
  /** As on the Vision Map: the average of the goals, unless the dream has its own typed progress. */
  progress: number;
};

export function buildRoadmap(dream: Dream, goals: Goal[], steps: VisionStep[], tasks: TaskItem[], showHidden: boolean): Roadmap {
  const index = indexPlan(dream, goals, steps, tasks);
  const stepById = new Map(steps.map((step) => [step.id, step]));
  let hidden = 0;
  const shown = <T extends Hideable>(records: T[]) => {
    if (showHidden) return records;
    const inView = records.filter(isInView);
    hidden += records.length - inView.length;
    return inView;
  };
  // What is under a hidden record is hidden with it, so it is counted too.
  if (!showHidden) {
    for (const goal of index.dreamGoals.filter((record) => !isInView(record))) {
      for (const step of index.stepsOf(goal.id)) hidden += 1 + index.tasksOf(step.id).length;
    }
  }
  const nodes = shown(index.dreamGoals).map((goal) => {
    const all = index.stepsOf(goal.id);
    if (!showHidden) {
      for (const step of all.filter((record) => !isInView(record))) hidden += index.tasksOf(step.id).length;
    }
    return {
      goal,
      steps: shown(all).map((step) => ({
        step,
        tasks: shown(index.tasksOf(step.id)),
        after: step.startsAfterStepId ? stepById.get(step.startsAfterStepId) : undefined,
      })),
    };
  });
  const progress = index.dreamGoals.length && !dream.progressCustom
    ? index.dreamGoals.reduce((sum, goal) => sum + goal.progressPercent, 0) / index.dreamGoals.length
    : Number(dream.progressPercent ?? 0);
  return { goals: nodes, nextStepId: nextStep(nodes), hidden, progress: Math.round(progress) };
}

/** A step nobody is meant to start now. */
const NOT_NEXT = ['COMPLETED', 'BLOCKED', 'PAUSED'];

/**
 * FR-128-09: the first step in path order that is not finished, Blocked or Paused, in a goal that is not finished
 * or Paused, and whose "starts after" step is finished.
 */
export function nextStep(goals: RoadmapGoal[]): number | null {
  for (const { goal, steps } of goals) {
    if (goal.status === 'COMPLETED' || goal.status === 'PAUSED') continue;
    const found = steps.find(({ step, after }) => !NOT_NEXT.includes(step.status) && (!after || after.status === 'COMPLETED'));
    if (found) return found.step.id;
  }
  return null;
}
