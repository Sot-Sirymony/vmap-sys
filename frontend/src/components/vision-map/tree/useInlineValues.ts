import { useEffect, useState } from 'react';
import type { RecordChangeResult, RecordKind } from '../../../api/recordChangeApi';
import { useLatestCallbacks } from '../../../hooks/useLatestCallbacks';
import { useRowChange, type RowChangeConfig } from '../../../hooks/useRowChange';
import type { Dream, Goal, TaskItem, VisionStep } from '../../../types/vision';
import { workStatusLabels, priorityLabels } from '../../../utils/enumLabels';
import { optionsFromLabels } from '../../common/FilterSelect';
import type { RowKind } from './treeModel';

type Options = {
  token: string;
  dream: Dream;
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  openRecord: (kind: RowKind, id: number) => void;
  onDataChange: () => Promise<void>;
};

type PlanRecord = { id: number; code: string; title: string; archived: boolean; status: string; priority: string; dueDate?: string | null; targetDate?: string | null };
type Saved = Pick<PlanRecord, 'priority' | 'dueDate' | 'targetDate'>;

const dateOf = (record: Saved) => record.dueDate ?? record.targetDate ?? null;

/** The changes of one kind of record, with calls that a kept row (NFR-122-04) can hold on to. */
function useKeptRowChange(config: RowChangeConfig) {
  const row = useRowChange(config);
  return { ...row, ...useLatestCallbacks({ change: row.change, dismiss: row.dismiss }) };
}

/**
 * V122 (FR-122-24): priority and date changed in the tree, with the calls and
 * the Undo of V103. What the server saved shows at once; the plan is then read
 * again, because a changed date or priority may move other rows.
 */
export function useInlineValues({ token, dream, goals, steps, tasks, openRecord, onDataChange }: Options) {
  const [saved, setSaved] = useState<ReadonlyMap<string, Saved>>(new Map());
  // The plan that was read after the change is the newer one.
  useEffect(() => setSaved((current) => (current.size === 0 ? current : new Map())), [dream, goals, steps, tasks]);

  const withSaved = <T extends PlanRecord>(kind: RowKind, record: T): T => ({ ...record, ...saved.get(`${kind}${record.id}`) });

  function onSaved(kind: RowKind) {
    return (result: RecordChangeResult) => {
      const record = result.record as PlanRecord | undefined;
      if (record) {
        const { priority, dueDate, targetDate } = record;
        setSaved((current) => new Map(current).set(`${kind}${result.id}`, kind === 'task' ? { priority, dueDate } : { priority, targetDate }));
      }
      void onDataChange();
    };
  }

  function config(kind: RowKind, records: PlanRecord[]) {
    return {
      token,
      kind: kind.toUpperCase() as RecordKind,
      statuses: optionsFromLabels(workStatusLabels),
      level: { field: 'PRIORITY' as const, options: optionsFromLabels(priorityLabels) },
      onSaved: onSaved(kind),
      openRecord: (id: number) => openRecord(kind, id),
      recordOf: (id: number) => {
        const found = records.find((record) => record.id === id);
        if (!found) return undefined;
        const record = withSaved(kind, found);
        return {
          code: record.code, title: record.title, archived: record.archived, completed: record.status === 'COMPLETED',
          values: { PRIORITY: record.priority, DATE: dateOf(record) },
        };
      },
    };
  }

  const rows = {
    dream: useKeptRowChange(config('dream', [dream])),
    goal: useKeptRowChange(config('goal', goals)),
    step: useKeptRowChange(config('step', steps)),
    task: useKeptRowChange(config('task', tasks)),
  };
  return { rows, withSaved };
}
