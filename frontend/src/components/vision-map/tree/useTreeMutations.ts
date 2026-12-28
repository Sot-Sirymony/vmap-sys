import { announceResume } from '../../move/resumeOffer';
import { useCallback, useEffect, useRef, useState } from 'react';
import { archiveDream, clearDreamCustomProgress, permanentlyDeleteDream, setDreamProgress, updateDream } from '../../../api/dreamApi';
import {
  archiveGoal, clearGoalCustomProgress, permanentlyDeleteGoal, reorderGoals, setGoalProgress, updateGoal, updateGoalStatus,
} from '../../../api/goalApi';
import { createProgressLog } from '../../../api/progressLogApi';
import {
  archiveStep, clearStepCustomProgress, permanentlyDeleteStep, reorderSteps, setStepProgress, updateStep, updateStepStatus,
} from '../../../api/stepApi';
import { archiveTask, permanentlyDeleteTask, reorderTasks, updateTask, updateTaskStatus } from '../../../api/taskApi';
import { movePlanItem, type MoveKind, type PlanMoveResult } from '../../../api/planMoveApi';
import { useArchive } from '../../../context/ArchiveContext';
import type { useToast } from '../../../context/ToastContext';
import { tr } from '../../../i18n/translate';
import type { Dream, DreamStatus, Goal, TaskItem, VisionStep, WorkStatus } from '../../../types/vision';
import { nudgeAfterTaskComplete } from '../../../utils/completionNudge';
import { dreamRequest, goalRequest, stepRequest, taskRequest } from '../../../utils/entityRequests';
import { workStatusLabels } from '../../../utils/enumLabels';
import type { StatusChange } from '../../../utils/statusChange';
import { useStatusUndo } from '../../../hooks/useStatusUndo';
import { PLAN_KIND } from '../../../utils/archiveTexts';
import { askServer } from '../../../utils/formErrors';
import { useMoveMessage } from '../../move/useMoveMessage';
import type { RowKind } from './treeModel';
import type { DragInfo } from './useRowDrag';
import { movedMessage } from '../../../utils/reorder';

/** FR-47-13: what a row says after an inline change. */
export type RowFeedback = { kind: 'saved' } | { kind: 'saving'; status: string } | { kind: 'error'; message: string; retry?: () => void };

/** How long "Saved" stays beside a row. */
export const SAVED_FOR_MS = 2000;

const keyOf = (kind: RowKind, id: number) => (kind === 'dream' ? 'dream' : `${kind[0]}${id}`);

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

type Options = {
  token: string;
  dream: Dream;
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  onDataChange: () => Promise<void>;
  onDreamPermanentlyDeleted?: () => void;
  showToast: ReturnType<typeof useToast>['showToast'];
  /** V115: brings a moved item into view. */
  onShow: (kind: MoveKind, id: number, parentId: number) => void;
};

/**
 * BRD 47 (FR-47-13): every change made from a row of the Tree. A change shows
 * "Saved" beside its row for two seconds; a failure stays on the row with the
 * reason and Try again. The row keeps showing the saved value, because the
 * Tree only ever shows what the server returned.
 */
export function useTreeMutations({ token, dream, goals, steps, tasks, onDataChange, onDreamPermanentlyDeleted, showToast, onShow }: Options) {
  const offerUndo = useStatusUndo(token);
  const sayMoved = useMoveMessage({ token, onChanged: onDataChange, onShow });
  const [feedback, setFeedback] = useState<Record<string, RowFeedback>>({});
  const [announcement, setAnnouncement] = useState('');
  const archives = useArchive();
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => () => timers.current.forEach((timer) => clearTimeout(timer)), []);

  const clearFeedback = useCallback((key: string) => {
    setFeedback((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }, []);

  /** `said`: a message with Undo says it already, so it is not read twice (V116, FR-116-02). */
  const markSaved = useCallback((key: string, said = false) => {
    const timer = timers.current.get(key);
    if (timer) clearTimeout(timer);
    setFeedback((current) => ({ ...current, [key]: { kind: 'saved' } }));
    if (!said) setAnnouncement(tr('Saved'));
    timers.current.set(key, setTimeout(() => {
      clearFeedback(key);
      setAnnouncement('');
    }, SAVED_FOR_MS));
  }, [clearFeedback]);

  const markError = useCallback((key: string, message: string, retry?: () => void) => {
    const timer = timers.current.get(key);
    if (timer) clearTimeout(timer);
    setFeedback((current) => ({ ...current, [key]: { kind: 'error', message, retry } }));
  }, []);

  /**
   * Runs one change for a row: reloads the plan, then marks the row saved; a
   * failure is kept on the row. `quiet` skips "Saved" for actions whose
   * result is plain to see (archive, restore, delete). `saving` shows on the
   * row until the server has answered; `after` runs once the plan was read again.
   */
  async function run(key: string, action: () => Promise<unknown>, fallback: string, quiet = false, saving?: RowFeedback,
    after?: () => void, said = false): Promise<boolean> {
    clearFeedback(key);
    const attempt = async (): Promise<boolean> => {
      if (saving) setFeedback((current) => ({ ...current, [key]: saving }));
      try {
        await action();
        await onDataChange();
        if (!quiet) markSaved(key, said);
        after?.();
        return true;
      } catch (error) {
        markError(key, messageOf(error, fallback), () => void attempt());
        return false;
      }
    };
    return attempt();
  }

  const goal = (id: number) => goals.find((item) => item.id === id);
  const step = (id: number) => steps.find((item) => item.id === id);
  const task = (id: number) => tasks.find((item) => item.id === id);

  function rename(kind: RowKind, id: number, title: string) {
    return run(keyOf(kind, id), async () => {
      if (kind === 'dream') await updateDream(token, dream.id, { ...dreamRequest(dream), title });
      else if (kind === 'goal') { const found = goal(id); if (found) await updateGoal(token, id, { ...goalRequest(found), title }); }
      else if (kind === 'step') { const found = step(id); if (found) await updateStep(token, id, { ...stepRequest(found), title }); }
      else { const found = task(id); if (found) await updateTask(token, id, { ...taskRequest(found), title }); }
    }, tr('Unable to rename.'));
  }

  /** V100 (FR-100-20): the change of a goal, step or task as Undo needs it; a dream has none. */
  function changeOf(kind: RowKind, id: number, after: { status: WorkStatus }): StatusChange | null {
    if (kind === 'goal') {
      const before = goal(id);
      return before ? { kind: 'GOAL', before, after: { ...before, ...after } } : null;
    }
    if (kind === 'step') {
      const before = step(id);
      return before ? { kind: 'STEP', before, after: { ...before, ...after }, parents: { goal: goal(before.goalId) } } : null;
    }
    const before = kind === 'task' ? task(id) : undefined;
    const above = before && step(before.stepId);
    return before ? { kind: 'TASK', before, after: { ...before, ...after }, parents: { step: above, goal: above && goal(above.goalId) } } : null;
  }

  function offerStatusUndo(kind: RowKind, id: number, after: { status: WorkStatus }) {
    const change = changeOf(kind, id, after);
    if (!change) return;
    const { title, status } = change.after;
    offerUndo(tr('"{title}" is now {status}.', { title, status: workStatusLabels[status] }), change, () => void onDataChange());
  }

  /** V122 (FR-122-21): `progress` goes with a task's status in the same save, such as Not started at 0%. */
  async function applyStatus(kind: RowKind, id: number, status: string, progress?: number) {
    const saved = await run(keyOf(kind, id), async () => {
      if (kind === 'dream') announceResume(dream, await updateDream(token, dream.id, { ...dreamRequest(dream), status: status as DreamStatus }));
      else {
        const send = { goal: updateGoalStatus, step: updateStepStatus, task: updateTaskStatus }[kind];
        const after = progress === undefined ? await send(token, id, status) : await updateTaskStatus(token, id, status, undefined, progress);
        offerStatusUndo(kind, id, { ...after, status: status as WorkStatus });
      }
    }, tr('Unable to update status.'), false, { kind: 'saving', status }, undefined, kind !== 'dream');
    if (saved && kind === 'task') afterTaskStatus(id, status);
  }

  function afterTaskStatus(id: number, status: string) {
    if (status === 'COMPLETED') {
      nudgeAfterTaskComplete({ token, completedTaskId: id, tasks, steps, goals, showToast, onApplied: () => void onDataChange() });
    }
  }

  /** V17 BL-FR-27: a task leaving Blocked, with what changed. V94: its dialog shows a refusal. */
  async function leaveBlocked(id: number, status: string, changeNote?: string) {
    await runAsked('task', id, async () => {
      const after = await (changeNote ? updateTaskStatus(token, id, status, changeNote) : updateTaskStatus(token, id, status));
      offerStatusUndo('task', id, { ...after, status: status as WorkStatus });
    }, tr('Unable to update status.'));
    await onDataChange();
    markSaved(keyOf('task', id), true);
    afterTaskStatus(id, status);
  }

  /** V38.6: a typed progress. Throws on failure, so the box puts the old value back. */
  async function saveProgress(kind: RowKind, id: number, percent: number) {
    const key = keyOf(kind, id);
    let failure: unknown = null;
    const saved = await run(key, async () => {
      try {
        if (kind === 'dream') await setDreamProgress(token, id, percent);
        else if (kind === 'goal') await setGoalProgress(token, id, percent);
        else if (kind === 'step') await setStepProgress(token, id, percent);
        else {
          await createProgressLog(token, {
            relatedTaskId: id, progressPercentBefore: Number(task(id)?.progressPercent ?? 0), progressPercentAfter: percent,
          });
        }
      } catch (error) {
        failure = error;
        throw error;
      }
    }, tr('Unable to save the progress.'));
    if (!saved) throw failure ?? new Error(tr('Unable to save the progress.'));
  }

  /** V38.13: drops a custom progress; the row follows its children again. */
  async function useAutoProgress(kind: RowKind, id: number) {
    const saved = await run(keyOf(kind, id), async () => {
      if (kind === 'dream') await clearDreamCustomProgress(token, id);
      else if (kind === 'goal') await clearGoalCustomProgress(token, id);
      else if (kind === 'step') await clearStepCustomProgress(token, id);
    }, tr('Unable to save the progress.'));
    if (!saved) throw new Error(tr('Unable to save the progress.'));
  }

  function saveOrder(kind: MoveKind, parentId: number, order: number[], id: number) {
    return run(keyOf(kind, id), async () => {
      if (kind === 'goal') await reorderGoals(token, parentId, order);
      else if (kind === 'step') await reorderSteps(token, parentId, order);
      else await reorderTasks(token, parentId, order);
    }, tr('Unable to reorder.'), false, undefined, undefined, true);
  }

  /** Drag-and-drop among siblings: the dragged row moves to the target's place. */
  function reorder(kind: 'goal' | 'step' | 'task', parentId: number, siblingIds: number[], draggedId: number, targetId: number) {
    const from = siblingIds.indexOf(draggedId);
    const to = siblingIds.indexOf(targetId);
    if (draggedId === targetId || from === -1 || to === -1) return Promise.resolve(false);
    const order = [...siblingIds];
    order.splice(from, 1);
    order.splice(to, 0, draggedId);
    return saveOrder(kind, parentId, order, draggedId);
  }

  /** FR-115-10: a new order by dragging has Undo, as Move up and Move down have. */
  async function drop({ kind, parentId, siblingIds, id }: DragInfo, targetId: number) {
    const saved = await reorder(kind, parentId, siblingIds, id, targetId);
    if (!saved) return;
    showToast(tr('Moved to place {position} of {count}.', { position: siblingIds.indexOf(targetId) + 1, count: siblingIds.length }), {
      action: { label: tr('Undo'), onClick: () => void saveOrder(kind, parentId, siblingIds, id) }, duration: 8000, key: 'plan-order',
    });
  }

  /**
   * V85 (FR-85-15): Move up or Move down by one place among the siblings, with
   * Undo in the toast; the touch way to do what drag and drop does.
   */
  async function moveBy(kind: 'goal' | 'step' | 'task', parentId: number, siblingIds: number[], id: number, delta: 1 | -1) {
    const from = siblingIds.indexOf(id);
    const target = siblingIds[from + delta];
    if (from === -1 || target === undefined) return false;
    const saved = await reorder(kind, parentId, siblingIds, id, target);
    if (saved) {
      showToast(movedMessage(delta, from + delta + 1, siblingIds.length), {
        action: { label: tr('Undo'), onClick: () => void saveOrder(kind, parentId, siblingIds, id) }, duration: 8000, key: 'plan-order',
      });
    }
    return saved;
  }

  /** FR-115-04 to FR-115-07: to the end of another parent, with Undo and Show. A refusal stays on the row. */
  async function moveTo(kind: MoveKind, id: number, parentId: number) {
    let moved: PlanMoveResult | undefined;
    return run(keyOf(kind, id), async () => {
      moved = await movePlanItem(token, kind, id, parentId);
    }, tr('Unable to move it.'), true, undefined, () => { if (moved) sayMoved(moved); });
  }

  /** V85 (FR-85-13): Blocked on a phone asks for the reason in the same sheet, and saves both together. */
  async function blockWithReason(id: number, reason: string) {
    return run(keyOf('task', id), async () => {
      const found = task(id);
      if (!found) return;
      const blocked = { status: 'BLOCKED' as const, blockerReason: reason };
      const after = await updateTask(token, id, { ...taskRequest(found), ...blocked });
      offerStatusUndo('task', id, { ...blocked, ...after });
    }, tr('Unable to update status.'), false, undefined, undefined, true);
  }

  /** V94: started from a question, which shows a refusal and closes only on success. */
  async function runAsked(kind: RowKind, id: number, action: () => Promise<unknown>, fallback: string) {
    clearFeedback(keyOf(kind, id));
    await askServer(action, fallback, { onGone: () => void onDataChange() });
  }

  async function archive(kind: RowKind, id: number) {
    const send = { dream: archiveDream, goal: archiveGoal, step: archiveStep, task: archiveTask }[kind];
    await runAsked(kind, id, () => send(token, id), tr('Unable to archive {kind}.', { kind: tr(kind) }));
    // V102 (FR-102-06): Undo brings back all of it.
    archives.announceArchived({ token, items: [{ kind: PLAN_KIND[kind], id }], message: tr('Archived.'), onChanged: onDataChange });
    await onDataChange();
  }

  /** The message says what came back, so the row itself shows only a refusal. */
  async function restore(kind: RowKind, id: number) {
    const key = keyOf(kind, id);
    clearFeedback(key);
    const title = (kind === 'dream' ? dream : (kind === 'goal' ? goals : kind === 'step' ? steps : tasks).find((item) => item.id === id))?.title;
    try {
      await archives.restore({ token, items: [{ kind: PLAN_KIND[kind], id }], title, onChanged: onDataChange });
    } catch (error) {
      markError(key, messageOf(error, tr('Unable to restore {kind}.', { kind: tr(kind) })), () => void restore(kind, id));
    }
  }

  async function remove(kind: RowKind, id: number) {
    const send = {
      dream: permanentlyDeleteDream, goal: permanentlyDeleteGoal, step: permanentlyDeleteStep, task: permanentlyDeleteTask,
    }[kind];
    await runAsked(kind, id, () => send(token, id), tr('Unable to permanently delete {kind}.', { kind: tr(kind) }));
    if (kind === 'dream') onDreamPermanentlyDeleted?.();
    else await onDataChange();
  }

  return {
    feedback, announcement, clearFeedback, markSaved,
    rename, applyStatus, leaveBlocked, saveProgress, useAutoProgress, drop, moveBy, moveTo, blockWithReason, archive, restore, remove,
  };
}

export type TreeMutations = ReturnType<typeof useTreeMutations>;
