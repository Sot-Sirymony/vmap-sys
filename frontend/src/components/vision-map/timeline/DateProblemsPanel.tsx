import { useState } from 'react';
import Link from '@mui/material/Link';
import { Button } from '../../common/Button';
import { useI18n } from '../../../i18n/I18nContext';
import type { DateChange } from '../../../hooks/useTimelineReschedule';
import { fromDay, toDay, type TimelineRow } from '../../../utils/timeline';
import { groupDateProblems, type DateProblem, type DateProblemKind } from './dateProblems';
import { KIND_LABEL, parentKind, shortDay } from './timelineText';

/** R-04: rows shown per group before Show more. */
const PAGE = 20;

const GROUP_TITLE: Record<DateProblemKind, string> = {
  late: 'Late ({count})',
  'after-parent': 'Ends after what it belongs to ({count})',
  'out-of-order': 'Steps out of order ({count})',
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
  } else if (other) {
    what = t('Ends {days} day(s) before the step before it, {title}', { days: problem.days, title: other.title });
  }

  return (
    <li className="vm-problems__item">
      <div className="vm-problems__what">
        {readOnly ? <span className="vm-problems__name">{name}</span>
          : <Link component="button" type="button" className="vm-problems__name" onClick={() => onOpen(row)}>{name}</Link>}
        <span className="map-meta">{what}</span>
      </div>
      {canFix && (
        <div className="vm-problems__fixes">
          {problem.kind === 'late' && (
            <>
              <input type="date" className="vm-undated__input" aria-label={t('New date for {title}', { title: row.title })}
                min={fromDay(today)} value={picked} onChange={(event) => setPicked(event.target.value)} />
              <Button variant="secondary" disabled={!picked || busy} onClick={() => void run(endChange(row, toDay(picked)))}>
                {picked ? t('Move to {date}', { date: shortDay(toDay(picked)) }) : t('Move')}
              </Button>
            </>
          )}
          {problem.kind !== 'late' && problem.suggestedEnd !== undefined && (
            <Button variant="secondary" disabled={busy} onClick={() => void run(endChange(row, problem.suggestedEnd as number))}>
              {t('Move to {date}', { date: shortDay(problem.suggestedEnd) })}
            </Button>
          )}
          {problem.kind === 'after-parent' && other && other.kind !== 'task' && (
            <Button variant="secondary" disabled={busy} onClick={() => void run(endChange(other, row.end))}>
              {t('Extend {title} to {date}', { title: other.title, date: shortDay(row.end) })}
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
