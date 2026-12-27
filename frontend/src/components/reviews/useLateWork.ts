import { useState } from 'react';
import { useRowChange } from '../../hooks/useRowChange';
import type { ReviewPeriodItem, TaskItem, WorkStatus } from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';
import { tr } from '../../i18n/translate';

type LateNow = { status: WorkStatus; dueDate: string | null; archived: boolean };

/** What was done about the late work of a review, for its closing screen. */
export type LateOutcome = { item: ReviewPeriodItem; done: boolean; date: string | null };

/**
 * V108 (FR-108-05): New date and Done for late work inside the review. Both
 * act at once, through the same change and Undo as the lists (V103).
 */
export function useLateWork(token: string, overdue: ReviewPeriodItem[]) {
  const [now, setNow] = useState<ReadonlyMap<number, LateNow>>(new Map());
  const stateOf = (item: ReviewPeriodItem): LateNow => now.get(item.id)
    ?? { status: item.status ?? 'NOT_STARTED', dueDate: item.dueDate ?? null, archived: false };

  const change = useRowChange({
    token,
    kind: 'TASK',
    recordOf: (id) => {
      const item = overdue.find((row) => row.id === id);
      if (!item) return undefined;
      const state = stateOf(item);
      return {
        code: item.code ?? undefined, title: item.title, archived: state.archived, completed: state.status === 'COMPLETED',
        values: { STATUS: state.status, DATE: state.dueDate },
      };
    },
    statuses: Object.entries(workStatusLabels).map(([value, label]) => ({ value, label: tr(label) })),
    onSaved: (result) => {
      const record = result.record as TaskItem | undefined;
      if (!record) return;
      setNow((current) => new Map(current).set(result.id, { status: record.status, dueDate: record.dueDate ?? null, archived: record.archived }));
    },
    openRecord: (id) => window.open(`/tasks?open=${id}`, '_blank', 'noopener'),
  });

  const outcomes: LateOutcome[] = overdue.flatMap((item) => {
    const state = stateOf(item);
    const done = state.status === 'COMPLETED';
    const moved = state.dueDate !== (item.dueDate ?? null);
    return done || moved ? [{ item, done, date: state.dueDate }] : [];
  });

  return { change, stateOf, outcomes };
}

export type LateWork = ReturnType<typeof useLateWork>;
