import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  applyRecordChanges, undoRecordChanges, MAX_RECORDS,
  type RecordChangeAnswers, type RecordChangeResult, type RecordField, type RecordKind,
} from '../api/recordChangeApi';
import { Button } from '../components/common/Button';
import { BulkMenu } from '../components/common/BulkMenu';
import { ChoiceQuestion, DateForAllDialog, MoveByDialog, TextQuestion } from '../components/common/BulkDialogs';
import { FormError } from '../components/common/FormError';
import { Modal } from '../components/common/Modal';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import { formatDay } from '../utils/formatDay';
import { toFailure, type FormFailure } from '../utils/formErrors';
import { addDays } from '../utils/growthContent';
import { localDateIso, personNow } from '../utils/localDate';
import { leftOutText, planChanges, refusalText, type BulkRecord, type Choice, type Planned, type ValueOption } from '../utils/recordChanges';

/** FR-103-19 (D-103-6): from this many records on, one question names the change and the number. */
const CONFIRM_FROM = 20;
/** FR-94-30: more records than this are counted, not listed. */
const MOST_LISTED = 10;

const NOUNS: Record<RecordKind, { one: string; many: string }> = {
  TASK: { one: 'task', many: 'tasks' },
  STEP: { one: 'step', many: 'steps' },
  GOAL: { one: 'goal', many: 'goals' },
  DREAM: { one: 'dream', many: 'dreams' },
  OBSTACLE: { one: 'obstacle', many: 'obstacles' },
  PARTNER: { one: 'person', many: 'people' },
};

export type BulkChangeConfig = {
  token: string | null | undefined;
  kind: RecordKind;
  recordOf: (id: number) => BulkRecord | undefined;
  statuses: ValueOption[];
  /** The second menu: Priority, or Severity for obstacles; left out where there is neither. */
  level?: { field: 'PRIORITY' | 'SEVERITY'; options: ValueOption[] };
  /** Whether the list has a date, and whether it may be empty. */
  date?: { optional: boolean };
  selectedIds: Set<number>;
  onSelectionChange: (ids: Set<number>) => void;
  /** Every record the search and filters leave in the list, across its pages. */
  visibleIds: number[];
  /** False while the list loads, so the selection is not thrown away. */
  ready: boolean;
  /** Shows a record as the server saved it, and the records it changed with it. */
  onSaved: (result: RecordChangeResult) => void;
  /** Opens a record that needs its form. */
  openRecord: (id: number) => void;
};

type Question = 'confirm' | 'reason' | 'note' | 'openSteps' | 'rootCause';

type Pending = {
  planned: Planned;
  choice: Choice;
  answers: RecordChangeAnswers;
  asked: Question[];
  question: Question;
};

type Report = {
  summary: string;
  /** Why nothing was sent or answered at all. */
  failure?: FormFailure;
  lines: { id: number; text: string; form: boolean }[];
  retry?: () => void;
  undo?: () => void;
};

/** V103 (WP2): the menus of the bulk bar, the questions they ask, and what happened. */
export function useBulkChange(config: BulkChangeConfig) {
  const { token, kind, recordOf, selectedIds, onSelectionChange, visibleIds, ready, onSaved, openRecord } = config;
  const { showToast, dropFollowUps } = useToast();
  const navigate = useNavigate();
  const [pending, setPending] = useState<Pending | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [dateDialog, setDateDialog] = useState<'all' | 'move' | null>(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const noun = NOUNS[kind];

  // FR-103-17 (BR-103-3): a record that left the list leaves the selection.
  const visibleKey = visibleIds.join(',');
  useEffect(() => {
    if (!ready || selectedIds.size === 0) return;
    const inView = new Set(visibleIds);
    const kept = [...selectedIds].filter((id) => inView.has(id));
    if (kept.length === selectedIds.size) return;
    onSelectionChange(new Set(kept));
    setLeft(selectedIds.size - kept.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey, ready]);

  const count = (number: number) => tr('{count} {items}', { count: number, items: tr(number === 1 ? noun.one : noun.many) });

  function valueLabel(field: RecordField, value: string) {
    if (field === 'DATE') return value ? formatDay(value) : tr('No date');
    const options = field === 'STATUS' ? config.statuses : config.level?.options ?? [];
    return options.find((option) => option.value === value)?.label ?? value;
  }

  const nameOf = (id: number) => {
    const record = recordOf(id);
    return record ? [record.code, record.title].filter(Boolean).join(' ') : `#${id}`;
  };

  function lineOf(result: RecordChangeResult, field: RecordField) {
    return {
      id: result.id,
      text: tr('{field}: {message}', { field: nameOf(result.id), message: refusalText(result, (value) => valueLabel(field, value)) }),
      form: result.code === 'NEEDS_FORM' || result.code === 'NEEDS_DECISION_CHECK' || result.code === 'NEEDS_WHY',
    };
  }

  function start(choice: Choice) {
    setLeft(0);
    const planned = planChanges(kind, [...selectedIds], recordOf, choice);
    if (planned.changes.length === 0) {
      showToast(leftOutText(planned) || tr('Nothing to change.'), { kind: 'info' });
      return;
    }
    if (planned.changes.length > MAX_RECORDS) {
      showToast(tr('Choose {count} or fewer to change them together.', { count: MAX_RECORDS }), { kind: 'warning' });
      return;
    }
    ask(planned, choice, {}, []);
  }

  /** The next question this change needs; with none left it is sent. */
  function ask(planned: Planned, choice: Choice, answers: RecordChangeAnswers, asked: Question[]) {
    const records = planned.changes.map((change) => ({ change, record: recordOf(change.id)! }));
    const to = 'value' in choice ? choice.value : null;
    const needed: [Question, boolean][] = [
      ['confirm', planned.changes.length >= CONFIRM_FROM],
      ['reason', choice.field === 'STATUS' && to === 'BLOCKED' && kind === 'TASK' && records.some(({ record }) => !record.blockerReason?.trim())],
      ['note', choice.field === 'STATUS' && kind === 'TASK' && to !== 'BLOCKED' && records.some(({ change }) => change.from === 'BLOCKED')],
      ['openSteps', choice.field === 'STATUS' && kind === 'GOAL' && to === 'COMPLETED' && records.some(({ record }) => (record.openSteps ?? 0) > 0)],
      ['rootCause', choice.field === 'STATUS' && kind === 'OBSTACLE' && to === 'RESOLVED' && records.some(({ record }) => !record.rootCause?.trim())],
    ];
    const question = needed.find(([name, needs]) => needs && !asked.includes(name))?.[0];
    if (question) {
      setPending({ planned, choice, answers, asked, question });
      return;
    }
    setPending(null);
    void send(planned, choice, answers);
  }

  function answer(extra: RecordChangeAnswers, planned = pending!.planned) {
    const { choice, answers, asked, question } = pending!;
    ask(planned, choice, { ...answers, ...extra }, [...asked, question]);
  }

  async function send(planned: Planned, choice: Choice, answers: RecordChangeAnswers) {
    if (!token) return;
    setBusy(true);
    setReport(null);
    let results: RecordChangeResult[];
    try {
      results = await applyRecordChanges(token, planned.changes, answers);
    } catch (error) {
      setReport({
        summary: tr('Nothing was changed'), lines: [], retry: () => void send(planned, choice, answers),
        failure: toFailure(error, tr('It could not be changed.'), { keepsText: false }),
      });
      return;
    } finally {
      setBusy(false);
    }
    results.forEach(onSaved);
    const saved = results.filter((result) => result.saved);
    const failed = results.filter((result) => !result.saved);
    const entries = saved.flatMap((result) => (result.undo ? [result.undo] : []));
    const undo = entries.length > 0 ? () => void undoChange(entries, choice.field) : undefined;
    const late = saved.filter((result) => result.warning?.code === 'AFTER_STEP_DATE').length;
    onSelectionChange(new Set(failed.map((result) => result.id)));
    if (failed.length === 0) {
      const value = 'moveDays' in choice ? choice.label : valueLabel(choice.field, choice.value ?? '');
      const message = [
        choice.field === 'DATE' && 'moveDays' in choice
          ? tr('{records} moved {amount}.', { records: count(saved.length), amount: value })
          : tr('{records} set to {value}.', { records: count(saved.length), value }),
        late > 0 ? tr('{count} are now after their step\'s date.', { count: late }) : '',
        leftOutText(planned),
      ].filter(Boolean).join(' ');
      showToast(message, undo ? { untilPageChange: true, action: { label: tr('Undo'), onClick: undo } } : undefined);
    } else {
      setReport({
        summary: [tr('{done} of {total} changed', { done: saved.length, total: results.length }), leftOutText(planned)].filter(Boolean).join('. '),
        lines: failed.map((result) => lineOf(result, choice.field)),
        // The records were updated from the answer, so the next try starts from what they hold now.
        retry: () => {
          const again = planChanges(kind, failed.map((result) => result.id), currentRecord(failed, choice.field), choice);
          void send(again, choice, answers);
        },
        undo,
      });
    }
    announceSteps(saved, choice);
  }

  /** The record as the refusal answered it, so that "Try again" does not send the old value. */
  function currentRecord(failed: RecordChangeResult[], field: RecordField) {
    return (id: number): BulkRecord | undefined => {
      const record = recordOf(id);
      const current = failed.find((result) => result.id === id)?.current;
      // Only "changed elsewhere" answers the value the record has now; other refusals answer a count or nothing.
      const elsewhere = failed.some((result) => result.id === id && result.code === 'CHANGED_ELSEWHERE');
      return record && elsewhere ? { ...record, values: { ...record.values, [field]: current || null } } : record;
    };
  }

  /** FR-103-16: at most one message about the steps that the change completed. */
  function announceSteps(saved: RecordChangeResult[], choice: Choice) {
    if (kind !== 'TASK' || choice.field !== 'STATUS') return;
    const steps = new Set(saved.flatMap((result) => (result.related ?? [])
      .filter((related) => related.kind === 'STEP' && (related.record as { status?: string }).status === 'COMPLETED')
      .map((related) => related.id)));
    if (steps.size > 0) {
      // It stands beside the message with Undo, and goes when the change is undone (FR-100-23).
      const to = steps.size === 1 ? `/steps?open=${[...steps][0]}` : '/steps?status=COMPLETED';
      showToast(steps.size === 1 ? tr('All tasks done in 1 step.') : tr('All tasks done in {count} steps.', { count: steps.size }), {
        kind: 'info', followUp: true, untilPageChange: true, action: { label: tr('See them'), onClick: () => void navigate(to) },
      });
    }
  }

  async function undoChange(entries: string[], field: RecordField) {
    if (!token) return;
    dropFollowUps();
    setReport(null);
    try {
      const results = await undoRecordChanges(token, entries);
      results.forEach(onSaved);
      const failed = results.filter((result) => !result.saved);
      if (failed.length === 0) {
        showToast(tr('Undone: {title}', { title: count(results.length) }), { kind: 'info' });
        return;
      }
      setReport({
        summary: tr('{done} of {total} undone', { done: results.length - failed.length, total: results.length }),
        lines: failed.map((result) => lineOf(result, field)),
      });
    } catch (error) {
      showToast(error instanceof Error ? tr(error.message) : tr('Unable to undo this.'), {
        kind: 'error', untilPageChange: true, action: { label: tr('Try again'), onClick: () => void undoChange(entries, field) },
      });
    }
  }

  function chooseDate(value: string) {
    if (value === 'ALL') setDateDialog('all');
    else if (value === 'MOVE') setDateDialog('move');
    else {
      const today = localDateIso(personNow());
      const date = value === 'NONE' ? null
        : value === 'TODAY' ? today
        : value === 'TOMORROW' ? addDays(today, 1)
        : addDays(today, ((8 - personNow().getDay()) % 7) || 7);
      start({ field: 'DATE', value: date, label: valueLabel('DATE', date ?? '') });
    }
  }

  const menus: ReactNode = (
    <>
      <BulkMenu label={tr('Status')} options={config.statuses} disabled={busy}
        onChoose={(value, label) => start({ field: 'STATUS', value, label })} />
      {config.level && (
        <BulkMenu label={config.level.field === 'SEVERITY' ? tr('Severity') : tr('Priority')} options={config.level.options} disabled={busy}
          onChoose={(value, label) => start({ field: config.level!.field, value, label })} />
      )}
      {config.date && (
        <BulkMenu label={tr('Date')} disabled={busy} onChoose={chooseDate} options={[
          { value: 'TODAY', label: tr('Today') },
          { value: 'TOMORROW', label: tr('Tomorrow') },
          { value: 'MONDAY', label: tr('Next Monday') },
          { value: 'ALL', label: tr('Set a date for all…') },
          { value: 'MOVE', label: tr('Move by…') },
          ...(config.date.optional ? [{ value: 'NONE', label: tr('No date') }] : []),
        ]} />
      )}
      {busy && <span role="status" className="field-hint">{tr('Saving...')}</span>}
    </>
  );

  const value = pending && ('value' in pending.choice ? valueLabel(pending.choice.field, pending.choice.value ?? '') : pending.choice.label);
  const cancel = () => setPending(null);
  const kept = pending ? pending.planned.changes.filter((change) => recordOf(change.id)?.blockerReason?.trim()).length : 0;
  const openGoals = pending ? pending.planned.changes.filter((change) => (recordOf(change.id)?.openSteps ?? 0) > 0) : [];

  const dialogs: ReactNode = (
    <>
      {left > 0 && <p role="status" className="field-hint">{tr('{count} left the list and are no longer selected.', { count: left })}</p>}
      {pending?.question === 'confirm' && (
        <ChoiceQuestion title={tr('Change {records}?', { records: count(pending.planned.changes.length) })} onCancel={cancel}
          choices={[{ label: tr('Change'), onClick: () => answer({}) }]}>
          <p>{'moveDays' in pending.choice
            ? tr('{records} will move {amount}.', { records: count(pending.planned.changes.length), amount: pending.choice.label })
            : tr('{records} will be set to {value}.', { records: count(pending.planned.changes.length), value: value ?? '' })}</p>
        </ChoiceQuestion>
      )}
      {pending?.question === 'reason' && (
        <TextQuestion title={tr('What is blocking them?')} label={tr('Blocker reason')} required confirmLabel={tr('Mark blocked')}
          note={kept > 0 ? tr('{count} already have a reason; those keep it.', { count: kept }) : undefined}
          onAnswer={(blockerReason) => answer({ blockerReason })} onCancel={cancel} />
      )}
      {pending?.question === 'note' && (
        <TextQuestion title={tr('No longer blocked')} label={tr('What changed, or what will you do differently?')} required={false}
          confirmLabel={tr('Save')} onAnswer={(changeNote) => answer(changeNote ? { changeNote } : {})} onCancel={cancel} />
      )}
      {pending?.question === 'openSteps' && (
        <ChoiceQuestion title={tr('Some goals still have open steps')} onCancel={cancel} choices={[
          { label: tr('Complete anyway'), onClick: () => answer({ confirmed: true }) },
          ...(openGoals.length < pending.planned.changes.length ? [{
            label: tr('Only the others'),
            onClick: () => answer({}, { ...pending.planned, changes: pending.planned.changes.filter((change) => !openGoals.includes(change)) }),
          }] : []),
        ]}>
          <ul>
            {openGoals.slice(0, MOST_LISTED).map((change) => (
              <li key={change.id}>{tr('{field}: {message}', { field: nameOf(change.id), message: tr('{count} steps are still open.', { count: recordOf(change.id)?.openSteps ?? 0 }) })}</li>
            ))}
            {openGoals.length > MOST_LISTED && <li>{tr('and {count} more', { count: openGoals.length - MOST_LISTED })}</li>}
          </ul>
        </ChoiceQuestion>
      )}
      {pending?.question === 'rootCause' && (
        <TextQuestion title={tr('What was the root cause?')} label={tr('Root cause')} required confirmLabel={tr('Resolve')}
          onAnswer={(rootCause) => answer({ rootCause })} onCancel={cancel} />
      )}
      {dateDialog === 'all' && (
        <DateForAllDialog onCancel={() => setDateDialog(null)} onChoose={(date) => {
          setDateDialog(null);
          start({ field: 'DATE', value: date, label: formatDay(date) });
        }} />
      )}
      {dateDialog === 'move' && (
        <MoveByDialog onCancel={() => setDateDialog(null)} onMove={(moveDays, label) => {
          setDateDialog(null);
          start({ field: 'DATE', moveDays, label });
        }} />
      )}
      {report && (
        <Modal title={report.summary} onClose={() => setReport(null)}>
          <div className="stack-list">
            {report.failure && <FormError failure={report.failure} />}
            <ul>
              {report.lines.slice(0, MOST_LISTED).map((line) => (
                <li key={line.id}>
                  {line.text}
                  {line.form && <> <Link to="#" onClick={(event) => {
                    event.preventDefault();
                    setReport(null);
                    openRecord(line.id);
                  }}>{tr('Open')}</Link></>}
                </li>
              ))}
              {report.lines.length > MOST_LISTED && <li>{tr('and {count} more', { count: report.lines.length - MOST_LISTED })}</li>}
            </ul>
            <div className="row-actions dialog-actions">
              {report.retry && <Button type="button" onClick={report.retry} disabled={busy}>{tr('Try again')}</Button>}
              {report.undo && <Button type="button" variant="secondary" onClick={report.undo}>{tr('Undo')}</Button>}
              <Button type="button" variant="secondary" onClick={() => setReport(null)}>{tr('Close')}</Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );

  return { menus, dialogs, busy, start };
}
