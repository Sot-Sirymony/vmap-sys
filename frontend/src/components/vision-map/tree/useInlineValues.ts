import { useEffect, useState } from 'react';
import type { RecordChangeResult, RecordKind } from '../../../api/recordChangeApi';
import { useLatestCallbacks } from '../../../hooks/useLatestCallbacks';
import { useRowChange, type RowChangeConfig } from '../../../hooks/useRowChange';
import type { Dream, Goal, TaskItem, VisionStep } from '../../../types/vision';
import { dreamStatusLabels, workStatusLabels, priorityLabels } from '../../../utils/enumLabels';
import { optionsFromLabels } from '../../common/FilterSelect';
import type { RowKind } from './treeModel';

type Options = {
  token: string;
  /** One dream on the Map; all of them on their Timeline (V124). */
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  openRecord: (kind: RowKind, id: number) => void;
  onDataChange: () => Promise<void>;
};

type PlanRecord = { id: number; code: string; title: string; archived: boolean; status: string; priority: string; dueDate?: string | null; targetDate?: string | null };
type Saved = Pick<PlanRecord, 'status' | 'priority' | 'dueDate' | 'targetDate'>;

const dateOf = (record: Pick<PlanRecord, 'dueDate' | 'targetDate'>) => record.dueDate ?? record.targetDate ?? null;

/** The changes of one kind of record, with calls that a kept row (NFR-122-04) can hold on to. */
function useKeptRowChange(config: RowChangeConfig) {
  const row = useRowChange(config);
  return { ...row, ...useLatestCallbacks({ change: row.change, dismiss: row.dismiss }) };
}

/**
 * V122 (FR-122-24): priority and date changed in the tree, with the calls and
 * the Undo of V103. What the server saved shows at once; the plan is then read
 * again, because a changed date or priority may move other rows. V124
 * (FR-124-23): the Table of the Timeline changes the status with it too.
 */
export function useInlineValues({ token, dreams, goals, steps, tasks, openRecord, onDataChange }: Options) {
  const [saved, setSaved] = useState<ReadonlyMap<string, Saved>>(new Map());
  // The plan that was read after the change is the newer one.
  useEffect(() => setSaved((current) => (current.size === 0 ? current : new Map())), [dreams, goals, steps, tasks]);

  const withSaved = <T extends PlanRecord>(kind: RowKind, record: T): T => ({ ...record, ...saved.get(`${kind}${record.id}`) });

  function onSaved(kind: RowKind) {
    return (result: RecordChangeResult) => {
      const record = result.record as PlanRecord | undefined;
      if (record) {
        const { status, priority, dueDate, targetDate } = record;
        setSaved((current) => new Map(current).set(`${kind}${result.id}`, kind === 'task' ? { status, priority, dueDate } : { status, priority, targetDate }));
      }
      void onDataChange();
    };
  }

  function config(kind: RowKind, records: PlanRecord[]) {
    return {
      token,
      kind: kind.toUpperCase() as RecordKind,
      statuses: kind === 'dream' ? optionsFromLabels(dreamStatusLabels) : optionsFromLabels(workStatusLabels),
      level: { field: 'PRIORITY' as const, options: optionsFromLabels(priorityLabels) },
      onSaved: onSaved(kind),
      openRecord: (id: number) => openRecord(kind, id),
      recordOf: (id: number) => {
        const found = records.find((record) => record.id === id);
        if (!found) return undefined;
        const record = withSaved(kind, found);
        return {
          code: record.code, title: record.title, archived: record.archived, completed: record.status === 'COMPLETED',
          values: { STATUS: record.status, PRIORITY: record.priority, DATE: dateOf(record) },
        };
      },
    };
  }

  const rows = {
    dream: useKeptRowChange(config('dream', dreams)),
    goal: useKeptRowChange(config('goal', goals)),
    step: useKeptRowChange(config('step', steps)),
    task: useKeptRowChange(config('task', tasks)),
  };
  return { rows, withSaved };
}
