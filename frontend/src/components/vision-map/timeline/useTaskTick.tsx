import { useState, type ReactNode } from 'react';
import { updateTaskStatus } from '../../../api/taskApi';
import { useToast } from '../../../context/ToastContext';
import { useStatusUndo } from '../../../hooks/useStatusUndo';
import { tr } from '../../../i18n/translate';
import type { Goal, TaskItem, VisionStep, WorkStatus } from '../../../types/vision';
import { nudgeAfterTaskComplete } from '../../../utils/completionNudge';
import { workStatusLabels } from '../../../utils/enumLabels';
import { leavesBlocked } from '../../../utils/taskBreakdown';
import { WhatChangedDialog } from '../../coaching/WhatChangedDialog';

type Options = {
  token: string | null | undefined;
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  onChanged: () => Promise<void> | void;
};

/**
 * V124 (FR-124-22): the tick circle of a task, with the rules of the Map
 * (FR-122-20 to FR-122-22): Completed and 100%, or Not started and 0%; a task
 * that leaves Blocked asks what changed; Undo, and the suggestion for the
 * step and goal above.
 */
export function useTaskTick({ token, goals, steps, tasks, onChanged }: Options) {
  const { showToast } = useToast();
  const offerUndo = useStatusUndo(token);
  const [ticking, setTicking] = useState<ReadonlyMap<number, boolean>>(new Map());
  const [asking, setAsking] = useState<TaskItem | null>(null);
  const [failed, setFailed] = useState<{ message: string; retry: () => void } | null>(null);

  async function save(task: TaskItem, done: boolean, note?: string) {
    if (!token) return;
    const status: WorkStatus = done ? 'COMPLETED' : 'NOT_STARTED';
    const after = await updateTaskStatus(token, task.id, status, note, done ? undefined : 0);
    const step = steps.find((item) => item.id === task.stepId);
    const goal = goals.find((item) => item.id === step?.goalId);
    offerUndo(tr('"{title}" is now {status}.', { title: task.title, status: workStatusLabels[status] }),
      { kind: 'TASK', before: task, after: { ...task, ...after, status }, parents: { step, goal } }, () => void onChanged());
    await onChanged();
    if (done) nudgeAfterTaskComplete({ token, completedTaskId: task.id, tasks, steps, goals, showToast, onApplied: () => void onChanged() });
  }

  async function send(task: TaskItem, done: boolean) {
    setFailed(null);
    setTicking((current) => new Map(current).set(task.id, done));
    try {
      await save(task, done);
    } catch (error) {
      setFailed({
        message: `${task.title}: ${error instanceof Error ? tr(error.message) : tr('Unable to update status.')}`,
        retry: () => void send(task, done),
      });
    } finally {
      setTicking((current) => {
        const next = new Map(current);
        next.delete(task.id);
        return next;
      });
    }
  }

  function tick(id: number, done: boolean) {
    const task = tasks.find((item) => item.id === id);
    if (!task || ticking.has(id)) return;
    if (done && leavesBlocked(task.status, 'COMPLETED')) setAsking(task);
    else void send(task, done);
  }

  const dialog: ReactNode = asking && (
    <WhatChangedDialog taskTitle={asking.title} onCancel={() => setAsking(null)}
      onSubmit={async (note) => {
        await save(asking, true, note);
        setAsking(null);
      }} />
  );

  return { tick, ticking, failed, dismiss: () => setFailed(null), dialog };
}

export type TaskTick = ReturnType<typeof useTaskTick>;
