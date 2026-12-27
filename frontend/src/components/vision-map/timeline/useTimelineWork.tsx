import { useMemo, useRef, useEffect, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import { useToast } from '../../../context/ToastContext';
import type { RowNote, RowPhase } from '../../../hooks/useRowChange';
import type { DateChange } from '../../../hooks/useTimelineReschedule';
import { tr } from '../../../i18n/translate';
import type { Dream, Goal, TaskItem, VisionStep, WorkStatus } from '../../../types/vision';
import { nudgeAfterTaskComplete } from '../../../utils/completionNudge';
import type { TimelineRow } from '../../../utils/timeline';
import { leavesBlocked } from '../../../utils/taskBreakdown';
import { WhatChangedDialog } from '../../coaching/WhatChangedDialog';
import { useInlineValues } from '../tree/useInlineValues';
import type { RowKind } from '../tree/treeModel';
import { useTaskTick } from './useTaskTick';

/** How long "Saved" stands beside a start date (FR-103-25). */
const SAVED_FOR_MS = 2000;

/** What the Table shows and changes of a row: the record as it is stored. */
export type WorkRecord = {
  id: number;
  title: string;
  status: string;
  archived: boolean;
  /** The dates of its own; null where the calendar worked one out. */
  startDate: string | null;
  endDate: string | null;
  blockerReason?: string | null;
};

type Options = {
  token: string | null | undefined;
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  onChanged: () => Promise<void>;
  onReschedule: (change: DateChange) => Promise<void>;
  openRecord: (kind: RowKind, id: number) => void;
};

/** A start date changed in its cell, through the forms' own endpoints; the server has no single-field change for it. */
function useStartDates(onReschedule: Options['onReschedule']) {
  const [phases, setPhases] = useState<ReadonlyMap<string, RowPhase>>(new Map());
  const [notes, setNotes] = useState<ReadonlyMap<string, RowNote>>(new Map());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  function put<V>(set: (update: (current: ReadonlyMap<string, V>) => ReadonlyMap<string, V>) => void, key: string, value: V | undefined) {
    set((current) => {
      const next = new Map(current);
      if (value === undefined) next.delete(key);
      else next.set(key, value);
      return next;
    });
  }

  async function change(row: TimelineRow, record: WorkRecord, startDate: string | null) {
    put(setNotes, row.key, undefined);
    put<RowPhase>(setPhases, row.key, 'saving');
    try {
      await onReschedule(row.kind === 'task'
        ? { kind: 'task', id: row.id, startDate, dueDate: record.endDate ?? '' }
        : { kind: row.kind, id: row.id, startDate });
      put<RowPhase>(setPhases, row.key, 'saved');
      timers.current.add(setTimeout(() => put(setPhases, row.key, undefined), SAVED_FOR_MS));
    } catch (error) {
      put(setPhases, row.key, undefined);
      put<RowNote>(setNotes, row.key, { tone: 'error', text: error instanceof Error ? tr(error.message) : tr('That date could not be saved.') });
    }
  }

  return { change, phase: (key: string) => phases.get(key), note: (key: string) => notes.get(key), dismiss: (key: string) => put(setNotes, key, undefined) };
}

/**
 * V124 (FR-124-22, FR-124-23): what a person can do with a row besides moving
 * its bar: complete a task with its circle, and in the Table change the start,
 * the due date and the status in their cells, with the controls, the messages
 * and the Undo of V103.
 */
export function useTimelineWork({ token, dreams, goals, steps, tasks, onChanged, onReschedule, openRecord }: Options) {
  const { showToast } = useToast();
  const ticks = useTaskTick({ token, goals, steps, tasks, onChanged });
  const inline = useInlineValues({ token: token ?? '', dreams, goals, steps, tasks, openRecord, onDataChange: onChanged });
  const starts = useStartDates(onReschedule);
  const [leaving, setLeaving] = useState<{ task: TaskItem; next: WorkStatus } | null>(null);
  const [completing, setCompleting] = useState<{ goal: Goal; open: number } | null>(null);

  const byId = useMemo(() => ({
    dream: new Map(dreams.map((item) => [item.id, item])),
    goal: new Map(goals.map((item) => [item.id, item])),
    step: new Map(steps.map((item) => [item.id, item])),
    task: new Map(tasks.map((item) => [item.id, item])),
  }), [dreams, goals, steps, tasks]);

  function recordOf(row: TimelineRow): WorkRecord | undefined {
    if (row.kind === 'task') {
      const task = byId.task.get(row.id);
      if (!task) return undefined;
      const { dueDate, startDate, blockerReason, ...rest } = inline.withSaved('task', task);
      return { ...rest, startDate: startDate ?? null, endDate: dueDate, blockerReason };
    }
    const found = byId[row.kind].get(row.id);
    if (!found) return undefined;
    const { targetDate, startDate, ...rest } = inline.withSaved(row.kind, found);
    return { ...rest, startDate: startDate ?? null, endDate: targetDate ?? null };
  }

  async function saveStatus(row: Pick<TimelineRow, 'kind' | 'id'>, next: string, options?: Parameters<typeof inline.rows.task.change>[3]) {
    const result = await inline.rows[row.kind].change(row.id, 'STATUS', next, options);
    if (token && result?.saved && row.kind === 'task' && next === 'COMPLETED') {
      nudgeAfterTaskComplete({ token, completedTaskId: row.id, tasks, steps, goals, showToast, onApplied: () => void onChanged() });
    }
  }

  /** The same questions as in the lists: what changed for a task that was blocked, and whether to complete a goal with open steps. */
  function changeStatus(row: TimelineRow, next: string) {
    const task = row.kind === 'task' ? byId.task.get(row.id) : undefined;
    if (task && leavesBlocked(task.status, next)) {
      setLeaving({ task, next: next as WorkStatus });
      return;
    }
    const goal = row.kind === 'goal' && next === 'COMPLETED' ? byId.goal.get(row.id) : undefined;
    const open = goal ? steps.filter((step) => step.goalId === goal.id && !step.archived && step.status !== 'COMPLETED').length : 0;
    if (goal && open > 0) setCompleting({ goal, open });
    else void saveStatus(row, next, next === 'COMPLETED' ? { answers: { confirmed: true } } : undefined);
  }

  const dialogs: ReactNode = (
    <>
      {ticks.dialog}
      {leaving && (
        <WhatChangedDialog taskTitle={leaving.task.title} onCancel={() => setLeaving(null)}
          onSubmit={async (changeNote) => {
            await saveStatus({ kind: 'task', id: leaving.task.id }, leaving.next, { answers: changeNote ? { changeNote } : undefined, throwOnRefusal: true });
            setLeaving(null);
          }} />
      )}
      {completing && (
        <ConfirmDialog title={tr('Complete "{title}"?', { title: completing.goal.title })}
          message={tr('{count} steps are still open.', { count: completing.open })} confirmLabel={tr('Complete anyway')}
          onClose={() => setCompleting(null)}
          onConfirm={() => {
            const { id } = completing.goal;
            setCompleting(null);
            void saveStatus({ kind: 'goal', id }, 'COMPLETED', { answers: { confirmed: true } });
          }} />
      )}
    </>
  );

  return {
    ticks,
    starts,
    recordOf,
    /** The one-field changes of V103 for a level: the due date and the status. */
    changes: (kind: RowKind) => inline.rows[kind],
    changeStatus,
    block: (row: TimelineRow, reason: string) => saveStatus(row, 'BLOCKED', { answers: { blockerReason: reason }, throwOnRefusal: true }),
    dialogs,
  };
}

export type TimelineWork = ReturnType<typeof useTimelineWork>;
