import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  applyRecordChanges, undoRecordChanges,
  type RecordChangeAnswers, type RecordChangeResult, type RecordField, type RecordKind,
} from '../api/recordChangeApi';
import { TextQuestion } from '../components/common/BulkDialogs';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import { failureText } from '../utils/formErrors';
import { formatDay } from '../utils/formatDay';
import { refusalText, type BulkRecord, type ValueOption } from '../utils/recordChanges';

/** FR-103-25: "Saving…" only when it takes this long, "Saved" for this long. */
const SLOW_AFTER = 1000;
const SAVED_FOR = 2000;

export type RowPhase = 'saving' | 'saved';

export type RowWayOut = { label: string; onClick?: () => void; to?: string };

/** FR-103-26: what stands under a row until it is closed. */
export type RowNote = { tone: 'error' | 'info'; text: string; retry?: () => void; wayOut?: RowWayOut };

export type RowChangeConfig = {
  token: string | null | undefined;
  kind: RecordKind;
  recordOf: (id: number) => BulkRecord | undefined;
  statuses: ValueOption[];
  level?: { field: 'PRIORITY' | 'SEVERITY'; options: ValueOption[] };
  /** Shows a record as the server saved it, and the records it changed with it. */
  onSaved: (result: RecordChangeResult) => void;
  openRecord: (id: number) => void;
  /** A way out this list knows better than the hook, such as a form opened with one field already set. */
  wayOut?: (result: RecordChangeResult) => RowWayOut | undefined;
};

type Options = {
  answers?: RecordChangeAnswers;
  /** For a dialog that asked something: a refusal is thrown, to be shown in the dialog. */
  throwOnRefusal?: boolean;
  /** Called instead of showing a note, when the list asks its own question for this refusal. */
  onRefused?: (result: RecordChangeResult) => boolean;
};

type Waiting = { id: number; field: RecordField; to: string | null };

/** V103 (WP3): changing one value where it stands in a list, with Undo. */
export function useRowChange(config: RowChangeConfig) {
  const { token, kind, recordOf, onSaved, openRecord } = config;
  const { showToast, dropFollowUps } = useToast();
  const [sent, setSent] = useState<ReadonlyMap<string, string | null>>(new Map());
  const [phases, setPhases] = useState<ReadonlyMap<string, RowPhase>>(new Map());
  const [notes, setNotes] = useState<ReadonlyMap<number, RowNote>>(new Map());
  const [rootCauseFor, setRootCauseFor] = useState<Waiting | null>(null);
  /** V108: the newest change of each record, for an Undo beside it inside a dialog, where the message cannot be reached. */
  const [undos, setUndos] = useState<ReadonlyMap<number, () => void>>(new Map());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  function later(milliseconds: number, run: () => void) {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, milliseconds);
    timers.current.add(timer);
    return timer;
  }

  const keyOf = (id: number, field: RecordField) => `${id}:${field}`;

  function setIn<K, V>(current: ReadonlyMap<K, V>, key: K, value: V | undefined): ReadonlyMap<K, V> {
    const next = new Map(current);
    if (value === undefined) next.delete(key);
    else next.set(key, value);
    return next;
  }

  const note = (id: number, value: RowNote | undefined) => setNotes((current) => setIn(current, id, value));

  function labelFor(field: RecordField, value: string) {
    if (field === 'DATE') return value ? formatDay(value) : tr('No date');
    const options = field === 'STATUS' ? config.statuses : config.level?.options ?? [];
    return options.find((option) => option.value === value)?.label ?? value;
  }

  function doneText(field: RecordField, title: string, value: string | null) {
    if (field === 'DATE') {
      if (!value) return tr('"{title}" now has no date.', { title });
      return kind === 'TASK'
        ? tr('"{title}" is now due {date}.', { title, date: formatDay(value) })
        : tr('"{title}" now has the target date {date}.', { title, date: formatDay(value) });
    }
    const label = labelFor(field, value ?? '');
    if (field === 'STATUS') return tr('"{title}" is now {status}.', { title, status: label });
    return field === 'PRIORITY'
      ? tr('"{title}" now has {priority} priority.', { title, priority: label })
      : tr('"{title}" now has {severity} severity.', { title, severity: label });
  }

  function wayOutOf(result: RecordChangeResult, field: RecordField): RowWayOut | undefined {
    const own = config.wayOut?.(result);
    if (own) return own;
    const id = result.id;
    switch (result.code) {
      case 'NEEDS_TASK': return { label: tr('Add task'), to: `/tasks?new=true&stepId=${id}` };
      case 'NEEDS_FORM':
      case 'NEEDS_DECISION_CHECK':
      case 'NEEDS_WHY': return { label: tr('Open it'), onClick: () => openRecord(id) };
      case 'DATE_BEFORE_CHILD':
      case 'DATE_BEFORE_START': {
        const earliest = result.suggestion;
        return earliest ? { label: tr('Use {date}', { date: formatDay(earliest) }), onClick: () => void change(id, field, earliest) } : undefined;
      }
      default: return undefined;
    }
  }

  async function change(id: number, field: RecordField, to: string | null, options: Options = {}): Promise<RecordChangeResult | undefined> {
    const record = recordOf(id);
    if (!token || !record) return undefined;
    const from = record.values[field] ?? null;
    if (from === to) return undefined;
    if (kind === 'OBSTACLE' && field === 'STATUS' && to === 'RESOLVED' && !record.rootCause?.trim() && !options.answers?.rootCause) {
      setRootCauseFor({ id, field, to });
      return undefined;
    }
    const key = keyOf(id, field);
    note(id, undefined);
    setSent((current) => setIn(current, key, to));
    setPhases((current) => setIn(current, key, undefined));
    const slow = later(SLOW_AFTER, () => setPhases((current) => setIn<string, RowPhase>(current, key, 'saving')));
    let result: RecordChangeResult;
    try {
      [result] = await applyRecordChanges(token, [{ kind, id, field, from, to }], options.answers);
    } catch (error) {
      setPhases((current) => setIn(current, key, undefined));
      if (options.throwOnRefusal) throw error;
      note(id, {
        tone: 'error', text: failureText(error, tr('It could not be changed.')),
        retry: () => void change(id, field, to, options),
      });
      return undefined;
    } finally {
      clearTimeout(slow);
      setSent((current) => setIn(current, key, undefined));
    }
    onSaved(result);
    if (!result.saved) {
      setPhases((current) => setIn(current, key, undefined));
      if (result.code === 'NEEDS_ROOT_CAUSE') {
        setRootCauseFor({ id, field, to });
        return result;
      }
      const text = refusalText(result, (value) => labelFor(field, value));
      if (options.throwOnRefusal) throw new Error(result.reason ?? text);
      if (!options.onRefused?.(result)) {
        // "Changed elsewhere" shows the present value; choosing again is the way on.
        const again = result.code === 'CHANGED_ELSEWHERE' || result.code === 'ARCHIVED' ? undefined : () => void change(id, field, to, options);
        note(id, { tone: 'error', text, retry: again, wayOut: wayOutOf(result, field) });
      }
      return result;
    }
    setPhases((current) => setIn<string, RowPhase>(current, key, 'saved'));
    later(SAVED_FOR, () => setPhases((current) => setIn(current, key, undefined)));
    if (result.warning?.code === 'AFTER_STEP_DATE') {
      note(id, {
        tone: 'info', text: tr('This is after the step\'s date, {date}.', { date: formatDay(result.warning.date) }),
        wayOut: { label: tr('Open the step'), to: `/steps?open=${result.warning.stepId}` },
      });
    }
    if (result.undo) {
      const entry = result.undo;
      setUndos((current) => setIn(current, id, () => void undo(entry, record.title)));
      showToast(doneText(field, record.title, to), {
        key: `row-${kind}-${id}`, untilPageChange: true, action: { label: tr('Undo'), onClick: () => void undo(entry, record.title) },
      });
    }
    return result;
  }

  async function undo(entry: string, title: string) {
    if (!token) return;
    dropFollowUps();
    try {
      const [result] = await undoRecordChanges(token, [entry]);
      onSaved(result);
      note(result.id, undefined);
      setUndos((current) => setIn(current, result.id, undefined));
      if (result.saved) showToast(tr('Undone: {title}', { title }), { kind: 'info' });
      else showToast(tr('"{title}" was changed elsewhere, so nothing was undone.', { title }), { kind: 'warning' });
    } catch (error) {
      showToast(failureText(error, tr('Unable to undo this.')), {
        kind: 'error', untilPageChange: true, action: { label: tr('Try again'), onClick: () => void undo(entry, title) },
      });
    }
  }

  const dialogs: ReactNode = rootCauseFor && (
    <TextQuestion title={tr('Root cause')} label={tr('What was the root cause?')} required confirmLabel={tr('Mark resolved')}
      onCancel={() => setRootCauseFor(null)}
      onAnswer={(rootCause) => {
        const { id, field, to } = rootCauseFor;
        setRootCauseFor(null);
        void change(id, field, to, { answers: { rootCause } });
      }} />
  );

  return {
    change,
    dialogs,
    /** The value to show: the one on its way to the server, or the record's own. */
    shown<T extends string | null | undefined>(id: number, field: RecordField, actual: T): T {
      const key = keyOf(id, field);
      return sent.has(key) ? (sent.get(key) as T) : actual;
    },
    phase: (id: number, field: RecordField) => phases.get(keyOf(id, field)),
    note: (id: number) => notes.get(id),
    dismiss: (id: number) => note(id, undefined),
    undoOf: (id: number) => undos.get(id),
  };
}

export type RowChange = ReturnType<typeof useRowChange>;
