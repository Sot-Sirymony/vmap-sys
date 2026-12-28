import { useState } from 'react';
import Link from '@mui/material/Link';
import { Button } from '../../common/Button';
import { useI18n } from '../../../i18n/I18nContext';
import type { DateChange } from '../../../hooks/useTimelineReschedule';
import { fromDay, toDay, type TimelineRow } from '../../../utils/timeline';
import { nextMondayIso } from '../../today/todayModel';
import { groupDateProblems, type DateProblem, type DateProblemKind } from './dateProblems';
import { KIND_LABEL, parentKind, shortDay } from './timelineText';

/** R-04: rows shown per group before Show more. */
const PAGE = 20;

const GROUP_TITLE: Record<DateProblemKind, string> = {
  late: 'Late ({count})',
  'after-parent': 'Ends after what it belongs to ({count})',
  'out-of-order': 'Steps out of order ({count})',
  'before-parent': 'Starts before what it belongs to ({count})',
  'before-wait': 'Starts before what it waits for ({count})',
};

const BEFORE_PARENT: Record<'dream' | 'goal' | 'step', string> = {
  dream: 'Starts {days} day(s) before its dream, {title}, starts on {date}',
  goal: 'Starts {days} day(s) before its goal, {title}, starts on {date}',
  step: 'Starts {days} day(s) before its step, {title}, starts on {date}',
};

/** V112 (FR-112-28): what a fix would leave wrong, said on its button. */
const AFTER_ITS: Record<'dream' | 'goal' | 'step', string> = {
  dream: '{days} day(s) after its dream',
  goal: '{days} day(s) after its goal',
  step: '{days} day(s) after its step',
};

const AFTER_PARENT: Record<'dream' | 'goal' | 'step', string> = {
  dream: 'Ends {days} day(s) after its dream, {title}, ends on {date}',
  goal: 'Ends {days} day(s) after its goal, {title}, ends on {date}',
  step: 'Ends {days} day(s) after its step, {title}, ends on {date}',
};

/** The change that gives a row a new end day; a task keeps its length (FR-49-08). */
export function endChange(row: Pick<TimelineRow, 'kind' | 'id' | 'start' | 'end' | 'startWorkedOut'>, endDay: number): DateChange {
  if (row.kind === 'task') {
    const shift = endDay - row.end;
    return { kind: 'task', id: row.id, startDate: row.startWorkedOut ? null : fromDay(row.start + shift), dueDate: fromDay(endDay) };
  }
  return { kind: row.kind, id: row.id, targetDate: fromDay(endDay) };
}

/** The change that gives a row a later start; its end stays. */
function startChange(row: Pick<TimelineRow, 'kind' | 'id' | 'end'>, startDay: number): DateChange {
  return row.kind === 'task'
    ? { kind: 'task', id: row.id, startDate: fromDay(startDay), dueDate: fromDay(row.end) }
    : { kind: row.kind, id: row.id, startDate: fromDay(startDay) };
}

type Props = {
  problems: DateProblem[];
  today: number;
  readOnly: boolean;
  onOpen: (row: TimelineRow) => void;
  /** Saves a fix; throws with the reason when refused. Without it, only Open is offered. */
  onFix?: (change: DateChange) => Promise<void>;
  /** V112 (FR-112-27): "Other date…" opens the window "Move dates". */
  onMoveDates?: (row: TimelineRow) => void;
};

/**
 * V49 (FR-49-08): what is late or impossible, grouped by rule, each with
 * what is wrong, by how much, and one-click fixes. A fix is an ordinary date
 * change: checked by the server and offered with Undo. A view-only timeline
 * lists the problems without fixes (AC-49-14).
 */
export function DateProblemsPanel({ problems, today, readOnly, onOpen, onFix, onMoveDates }: Props) {
  const { t } = useI18n();
  const [shown, setShown] = useState<Record<string, number>>({});
  const groups = groupDateProblems(problems);
  return (
    <section id="vm-date-problems" className="vm-problems" aria-label={t('Date problems')}>
      {groups.length === 0 && <p className="map-meta">{t('No date problems. Everything is on time and fits.')}</p>}
      {groups.map((group) => {
        const limit = shown[group.kind] ?? PAGE;
        return (
          <div key={group.kind} className="vm-problems__group">
            <h3 className="vm-problems__title">{t(GROUP_TITLE[group.kind], { count: group.items.length })}</h3>
            <ul className="vm-problems__list">
              {group.items.slice(0, limit).map((problem) => (
                <ProblemRow key={problem.key} problem={problem} today={today} canFix={!readOnly && Boolean(onFix)} onOpen={onOpen} onFix={onFix} onMoveDates={onMoveDates} readOnly={readOnly} />
              ))}
            </ul>
            {group.items.length > limit && (
              <button type="button" className="map-link-button" onClick={() => setShown({ ...shown, [group.kind]: limit + PAGE })}>
                {t('Show more ({count})', { count: group.items.length - limit })}
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}

function ProblemRow({ problem, today, canFix, readOnly, onOpen, onFix, onMoveDates }: {
  problem: DateProblem; today: number; canFix: boolean; readOnly: boolean; onOpen: (row: TimelineRow) => void; onFix?: (change: DateChange) => Promise<void>; onMoveDates?: (row: TimelineRow) => void;
}) {
  const { t } = useI18n();
  const { row, other } = problem;
  const [picked, setPicked] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const name = `${t(KIND_LABEL[row.kind])} ${row.code} · ${row.title}`;

  async function run(change: DateChange) {
    if (!onFix) return;
    setBusy(true);
    setError('');
    try {
      await onFix(change);
    } catch (fixError) {
      setError(fixError instanceof Error ? fixError.message : t('That date could not be saved.'));
    } finally {
      setBusy(false);
    }
  }

  let what = '';
  if (problem.kind === 'late') {
    what = t('{days} day(s) late: it was due on {date}', { days: problem.days, date: shortDay(row.end) });
  } else if (problem.kind === 'after-parent' && other) {
    what = t(AFTER_PARENT[parentKind(row) ?? 'goal'], { days: problem.days, title: other.title, date: shortDay(other.end) });
  } else if (problem.kind === 'before-parent' && other) {
    what = t(BEFORE_PARENT[parentKind(row) ?? 'goal'], { days: problem.days, title: other.title, date: shortDay(other.start) });
  } else if (problem.kind === 'before-wait' && other) {
    what = t('Starts {days} day(s) before {title} ends on {date}', { days: problem.days, title: other.title, date: shortDay(other.end) });
  } else if (other) {
    what = t('Ends {days} day(s) before the step before it, {title}', { days: problem.days, title: other.title });
  }

  // FR-112-28: a fix is offered only when the rules allow it (nothing ends before what is under it) and never in the past.
  const allowed = (end: number) => end >= today && end >= (problem.latestChildEnd ?? end);
  const warned = (label: string, end: number, parent: TimelineRow | undefined, of: TimelineRow) => {
    const kind = parentKind(of);
    return parent && kind && end > parent.end ? `${label} (${t(AFTER_ITS[kind], { days: end - parent.end })})` : label;
  };
  const move = (end: number, label: string) => (
    <Button key={label} variant="secondary" disabled={busy} onClick={() => void run(endChange(row, end))}>
      {warned(label, end, problem.parent, row)}
    </Button>
  );
  const nextMonday = toDay(nextMondayIso(fromDay(today)));

  return (
    <li className="vm-problems__item">
      <div className="vm-problems__what">
        {readOnly ? <span className="vm-problems__name">{name}</span>
          : <Link component="button" type="button" className="vm-problems__name" onClick={() => onOpen(row)}>{name}</Link>}
        <span className="map-meta">{what}</span>
      </div>
      {canFix && (
        <div className="vm-problems__fixes">
          {problem.kind === 'late' && allowed(today + 1) && move(today + 1, t('Tomorrow'))}
          {problem.kind === 'late' && allowed(nextMonday) && nextMonday !== today + 1 && move(nextMonday, t('Next Monday'))}
          {problem.kind === 'late' && !onMoveDates && (
            <>
              <input type="date" className="vm-undated__input" aria-label={t('New date for {title}', { title: row.title })}
                min={fromDay(today)} value={picked} onChange={(event) => setPicked(event.target.value)} />
              <Button variant="secondary" disabled={!picked || busy} onClick={() => void run(endChange(row, toDay(picked)))}>
                {picked ? t('Move to {date}', { date: shortDay(toDay(picked)) }) : t('Move')}
              </Button>
            </>
          )}
          {problem.suggestedEnd !== undefined && allowed(problem.suggestedEnd)
            && move(problem.suggestedEnd, t('Move to {date}', { date: shortDay(problem.suggestedEnd) }))}
          {problem.suggestedStart !== undefined && problem.suggestedStart >= today && (
            <Button variant="secondary" disabled={busy}
              onClick={() => void run(startChange(row, problem.suggestedStart as number))}>
              {t('Start on {date}', { date: shortDay(problem.suggestedStart) })}
            </Button>
          )}
          {problem.kind === 'after-parent' && other && other.kind !== 'task' && row.end >= today && (
            <Button variant="secondary" disabled={busy} onClick={() => void run(endChange(other, row.end))}>
              {warned(t('Extend {title} to {date}', { title: other.title, date: shortDay(row.end) }), row.end, problem.otherParent, other)}
            </Button>
          )}
          {onMoveDates && <Button variant="secondary" onClick={() => onMoveDates(row)}>{t('Other date…')}</Button>}
          <Button variant="secondary" onClick={() => onOpen(row)}>{t('Open')}</Button>
        </div>
      )}
      {error && <span className="vm-undated__error" role="alert">{error}</span>}
    </li>
  );
}
