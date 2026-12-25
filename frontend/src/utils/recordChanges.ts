import type { RecordChange, RecordChangeResult, RecordField, RecordKind } from '../api/recordChangeApi';
import { tr } from '../i18n/translate';
import { addDays } from './growthContent';
import { formatDay } from './formatDay';

export type ValueOption = { value: string; label: string };

/** What a bulk change needs to know about a record of one list. */
export type BulkRecord = {
  code?: string;
  title: string;
  archived: boolean;
  completed: boolean;
  values: Partial<Record<RecordField, string | null>>;
  /** Set on a task that is blocked, or that already has a reason stored. */
  blockerReason?: string | null;
  /** Goals: steps not yet completed. */
  openSteps?: number;
  /** Obstacles: whether a root cause is already written. */
  rootCause?: string | null;
};

/** What the person chose: one value for all, or each record's own date moved. */
export type Choice =
  | { field: RecordField; value: string | null; label: string }
  | { field: 'DATE'; moveDays: number; label: string };

export type Planned = {
  changes: RecordChange[];
  /** FR-103-17: left out because they are archived, or completed (D-103-4). */
  archived: number[];
  completed: number[];
  /** FR-103-10: records without a date, left out of "Move by". */
  undated: number[];
};

/** Turns a choice into one change per record that it can apply to. */
export function planChanges(kind: RecordKind, ids: readonly number[], recordOf: (id: number) => BulkRecord | undefined, choice: Choice): Planned {
  const planned: Planned = { changes: [], archived: [], completed: [], undated: [] };
  for (const id of ids) {
    const record = recordOf(id);
    if (!record) continue;
    if (record.archived) {
      planned.archived.push(id);
      continue;
    }
    if (record.completed && (choice.field === 'PRIORITY' || choice.field === 'SEVERITY' || choice.field === 'DATE')) {
      planned.completed.push(id);
      continue;
    }
    const from = record.values[choice.field] ?? null;
    let to: string | null;
    if ('moveDays' in choice) {
      if (!from) {
        planned.undated.push(id);
        continue;
      }
      to = addDays(from, choice.moveDays);
    } else {
      to = choice.value;
    }
    planned.changes.push({ kind, id, field: choice.field, from, to });
  }
  return planned;
}

/** What was left out, as sentences to add to the message. */
export function leftOutText(planned: Planned): string {
  return [
    planned.archived.length > 0 ? tr('{count} archived left out.', { count: planned.archived.length }) : '',
    planned.completed.length > 0 ? tr('{count} completed left out.', { count: planned.completed.length }) : '',
    planned.undated.length > 0 ? tr('{count} without a date left out.', { count: planned.undated.length }) : '',
  ].filter(Boolean).join(' ');
}

/** The reason a record was not changed, in the person's language. */
export function refusalText(result: RecordChangeResult, labelFor: (field: string) => string): string {
  switch (result.code) {
    case 'ARCHIVED': return tr('It is archived.');
    case 'CHANGED_ELSEWHERE': return tr('Changed elsewhere to {value}. Change it again if you still want to.', { value: labelFor(result.current ?? '') });
    case 'NEEDS_REASON': return tr('A blocked task needs a blocker reason.');
    case 'NEEDS_TASK': return tr('A complex step needs at least one task before it is completed.');
    case 'OPEN_STEPS': return tr('{count} steps are still open.', { count: result.current ?? '' });
    case 'NEEDS_WHY': return tr('Write why this matters first.');
    case 'NEEDS_DECISION_CHECK': return tr('Answer the decision check first.');
    case 'NEEDS_ROOT_CAUSE': return tr('Write the root cause first.');
    case 'NEEDS_FORM': return tr('This needs the form.');
    case 'DATE_BEFORE_CHILD': return tr('The date is before something under it. The earliest date is {date}.', { date: formatDay(result.suggestion) });
    case 'DATE_BEFORE_START': return tr('The date is before the start date. The earliest date is {date}.', { date: formatDay(result.suggestion) });
    case 'DATE_REQUIRED': return tr('This needs a date.');
    case 'NOT_FOUND': return tr('It was not found.');
    default: return result.reason ? tr(result.reason) : tr('It could not be changed.');
  }
}
