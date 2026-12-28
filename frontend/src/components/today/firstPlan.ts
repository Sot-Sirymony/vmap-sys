import { useEffect, useState } from 'react';
import { listDreams } from '../../api/dreamApi';
import { listGoals } from '../../api/goalApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';

export type PlanLine = 'dream' | 'goals' | 'steps' | 'task';
export const PLAN_LINES: PlanLine[] = ['dream', 'goals', 'steps', 'task'];

export type FirstPlan =
  /** Not known yet whether this is a new person. */
  | { state: 'loading' }
  /** No dream yet: the welcome (FR-99-12, FR-99-13). */
  | { state: 'new' }
  /** A dream and no task yet (FR-99-14). */
  | { state: 'building'; dreamId: number; done: Record<PlanLine, boolean> }
  /** Everybody else: Today as it always was. */
  | { state: 'none' };

const NONE: FirstPlan = { state: 'none' };
const keyOf = (userId: number | undefined) => `vms.firstPlan.${userId ?? 0}`;

/** What this browser remembers: the first task exists, or the person hid the block. */
function remembered(userId: number | undefined): string | null {
  try {
    return localStorage.getItem(keyOf(userId));
  } catch {
    return null;
  }
}

function remember(userId: number | undefined, value: 'done' | 'hidden') {
  try {
    localStorage.setItem(keyOf(userId), value);
  } catch {
    // Without storage it is asked again next time.
  }
}

async function read(token: string, userId: number | undefined, hidden: boolean): Promise<FirstPlan> {
  const dreams = await listDreams(token, true);
  if (dreams.length === 0) return { state: 'new' };
  const live = dreams.filter((dream) => !dream.archived);
  const dream = live.find((item) => item.current) ?? live[0];
  if (hidden || !dream) return NONE;
  const [goals, steps, tasks] = await Promise.all([listGoals(token), listSteps(token), listTasks(token, true)]);
  if (tasks.length > 0) {
    remember(userId, 'done');
    return NONE;
  }
  const mine = new Set(goals.filter((goal) => goal.dreamId === dream.id).map((goal) => goal.id));
  return {
    state: 'building',
    dreamId: dream.id,
    done: { dream: true, goals: mine.size > 0, steps: steps.some((step) => mine.has(step.goalId)), task: false },
  };
}

/**
 * V99 (FR-99-12 to FR-99-15, NFR-99-04): whether Today welcomes a new person.
 * `hasTask` is what the day already shows; a person with a task is never asked
 * about again on this browser. When the answer cannot be read, Today is as usual.
 */
export function useFirstPlan(token: string | null | undefined, userId: number | undefined, hasTask: boolean,
  dayRead = true) {
  const [plan, setPlan] = useState<FirstPlan>(() => (remembered(userId) === 'done' ? NONE : { state: 'loading' }));
  const [hidden, setHidden] = useState(() => remembered(userId) === 'hidden');

  useEffect(() => {
    // V130: before the day is read, a person with a task looks like a new one.
    if (!token || !dayRead || hasTask || remembered(userId) === 'done') return undefined;
    let live = true;
    read(token, userId, remembered(userId) === 'hidden')
      .then((found) => live && setPlan(found))
      .catch(() => live && setPlan(NONE));
    return () => {
      live = false;
    };
  }, [token, userId, hasTask, dayRead]);

  useEffect(() => {
    if (hasTask) remember(userId, 'done');
  }, [hasTask, userId]);

  return {
    plan: hasTask ? NONE : plan,
    hidden,
    hide: () => {
      remember(userId, 'hidden');
      setHidden(true);
    },
  };
}
