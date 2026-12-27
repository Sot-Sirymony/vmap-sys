import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getWeekPlan } from '../../api/taskApi';
import { useAuth } from '../../context/AuthContext';
import { usePlanWeek, type WeekItem } from '../../hooks/usePlanWeek';
import { tr } from '../../i18n/translate';
import { useStatusUndo } from '../../hooks/useStatusUndo';
import { addDays } from '../../utils/growthContent';
import { workStatusLabels } from '../../utils/enumLabels';
import { changeStatus } from '../../utils/statusChange';
import type { WeekPlan, WorkStatus } from '../../types/vision';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { ICON_SIZE } from '../../design/sizes';
import { AddToWeekDialog } from './AddToWeekDialog';

type Kind = 'TASK' | 'STEP';

type Props = {
  token: string;
  /** Opens the task's or step's record detail. */
  onOpen?: (kind: Kind, id: number) => void;
  /** After a tick: the page reloads its tasks and may suggest finishing the step or goal (rule 11). */
  onCompleted?: (kind: Kind, id: number) => void;
  onChanged?: () => void;
};

/** V111 (FR-111-20): one row of the week, a task or a step. */
type Row = {
  kind: Kind; id: number; title: string; status: WorkStatus; dueDate?: string | null;
  /** In the week because it was planned for it, not only by its due date. */
  planned: boolean;
  /** A step's tasks, and how far they are. */
  taskCount: number; progress: number;
};
type Goal = { goalId: number; goalTitle: string; rows: Row[] };
type Group = { dreamId: number; dreamTitle: string; goals: Goal[] };

/** Rows grouped by dream, then goal, in the server's order; a goal's planned steps stand before its tasks. */
function groupRows(plan: WeekPlan): Group[] {
  const groups: Group[] = [];
  const goalOf = (item: { goalId: number; goalTitle: string; dreamId: number; dreamTitle: string }): Goal => {
    let dream = groups.find((group) => group.dreamId === item.dreamId);
    if (!dream) {
      dream = { dreamId: item.dreamId, dreamTitle: item.dreamTitle, goals: [] };
      groups.push(dream);
    }
    let goal = dream.goals.find((other) => other.goalId === item.goalId);
    if (!goal) {
      goal = { goalId: item.goalId, goalTitle: item.goalTitle, rows: [] };
      dream.goals.push(goal);
    }
    return goal;
  };
  for (const step of plan.steps) {
    goalOf(step).rows.push({
      kind: 'STEP', id: step.id, title: step.title, status: step.status, dueDate: step.dueDate, planned: true,
      taskCount: step.taskCount, progress: Math.round(step.progressPercent ?? 0),
    });
  }
  for (const task of plan.tasks) {
    goalOf(task).rows.push({
      kind: 'TASK', id: task.id, title: task.title, status: task.status, dueDate: task.dueDate, planned: task.reason === 'PLANNED',
      taskCount: 0, progress: 0,
    });
  }
  return groups;
}

const keyOf = (item: { kind: Kind; id: number }) => `${item.kind}-${item.id}`;
const tenth = (hours: number) => Math.round(hours * 10) / 10;

/** V111 (FR-111-21): "About 9 h planned · you have 6 h a week · 2 without an estimate". */
export function weekHoursLine(hours: NonNullable<WeekPlan['hours']>): string {
  return [
    tr('About {hours} h planned', { hours: tenth(hours.planned) }),
    hours.perWeek ? tr('you have {hours} h a week', { hours: tenth(hours.perWeek) }) : '',
    hours.unestimated ? tr(hours.unestimated === 1 ? '1 item without an estimate' : '{count} items without an estimate', { count: hours.unestimated }) : '',
  ].filter(Boolean).join(' · ');
}

/** V111 (FR-111-22): Leave them, remembered on this device for this person and this week. */
const leftKey = (userId: number | undefined, week: string) => `vms-week-left:${userId ?? ''}:${week}`;

function wasLeft(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

/** "{done} of {planned} · {percent}%", or "No tasks planned" (BR-68-2). */
export function tasksDoneLine(planned: number, done: number, percent?: number | null) {
  return planned === 0 || percent == null
    ? tr('No tasks planned')
    : tr('Tasks done: {done} of {planned} · {percent}%', { done, planned, percent });
}

/**
 * V68 GM-FR-03: This week's plan. The tasks planned for a week (a planned
 * week wins, else the due date), grouped by dream and goal, with a Done tick
 * and Undo. Ticking never changes the step or goal status.
 *
 * V111 (WP3): the week is planned here. Add to this week takes open tasks and
 * steps in, Take out of this week and Next week move them, the top line says
 * how full the week is, and last week's open items can be taken along. Only
 * the planned week changes, never a date (BR-111-3).
 */
export function WeekPlanView({ token, onOpen, onCompleted, onChanged }: Props) {
  const { user } = useAuth();
  const offerUndo = useStatusUndo(token);
  const [weekStart, setWeekStart] = useState<string | undefined>(undefined);
  const [plan, setPlan] = useState<WeekPlan | null>(null);
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [left, setLeft] = useState(false);
  const top = useRef<HTMLParagraphElement>(null);
  // The status each record had before it was ticked, for unticking.
  const before = useRef(new Map<string, WorkStatus>());

  const load = useCallback(async (week?: string) => {
    setError('');
    try {
      setPlan(await getWeekPlan(token, week));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : tr('Unable to load this week.'));
    }
  }, [token]);

  useEffect(() => {
    void load(weekStart);
  }, [load, weekStart]);

  const changedRef = useRef(onChanged);
  changedRef.current = onChanged;
  const reloadAll = useCallback(() => {
    void load(weekStart);
    changedRef.current?.();
  }, [load, weekStart]);
  const { planWeek, saving, error: planError } = usePlanWeek(token, reloadAll);

  async function setStatus(row: Row, next: WorkStatus) {
    setBusyKey(keyOf(row));
    setError('');
    try {
      const change = await changeStatus(token, row.kind, row.id, next);
      await load(weekStart);
      onChanged?.();
      return { change };
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : tr('Unable to update the status.'));
      return null;
    } finally {
      setBusyKey(null);
    }
  }

  async function toggle(row: Row, checked: boolean) {
    if (checked) {
      before.current.set(keyOf(row), row.status);
      const saved = await setStatus(row, 'COMPLETED');
      if (saved) {
        offerUndo(tr('Marked "{title}" done.', { title: row.title }), saved.change, reloadAll);
        onCompleted?.(row.kind, row.id);
      }
    } else {
      const previous = before.current.get(keyOf(row));
      const next = previous && previous !== 'COMPLETED' ? previous : 'IN_PROGRESS';
      const saved = await setStatus(row, next);
      if (saved) offerUndo(tr('"{title}" is now {status}.', { title: row.title, status: workStatusLabels[next] }), saved.change, reloadAll);
    }
  }

  if (!plan) {
    return error ? <ErrorMessage message={error} onRetry={() => void load(weekStart)} /> : <Loading />;
  }
  const present = plan.weekStart === plan.thisWeek;
  const nextWeek = addDays(plan.weekStart, 7);
  const groups = groupRows(plan);
  const lastWeek: WeekItem[] = (plan.lastWeekOpen ?? []).map((item) => ({ ...item, from: addDays(plan.weekStart, -7) }));
  const key = leftKey(user?.id, plan.weekStart);
  const showLastWeek = present && lastWeek.length > 0 && !left && !wasLeft(key);
  const addLabel = present ? tr('Add to this week') : tr('Add to the week of {date}', { date: plan.weekStart });

  // The row or line pressed goes away, so the keyboard goes on from the top line (NFR-111-07).
  const move = (items: WeekItem[], week: string, message: string) => planWeek(items, week, message)
    .then((saved) => {
      if (saved) top.current?.focus();
      return saved;
    });
  const itemOf = (row: Row): WeekItem => ({ kind: row.kind, id: row.id, title: row.title, from: plan.weekStart });
  const intoThisWeek = (items: WeekItem[]) => move(items, plan.weekStart, items.length === 1
    ? tr('Planned for this week: {title}', { title: items[0].title })
    : tr('{count} items planned for this week.', { count: items.length }));

  return (
    <Card className="week-plan" component="section" aria-label={tr("This week's plan")}>
      <CardContent>
        <div className="list-controls">
          <IconButton aria-label={tr('Previous week')} onClick={() => setWeekStart(addDays(plan.weekStart, -7))}>
            <ChevronLeft size={ICON_SIZE.nav} aria-hidden="true" />
          </IconButton>
          <strong>{tr('Week of {date}', { date: plan.weekStart })}</strong>
          <IconButton aria-label={tr('Next week')} onClick={() => setWeekStart(nextWeek)}>
            <ChevronRight size={ICON_SIZE.nav} aria-hidden="true" />
          </IconButton>
          {!present && (
            <Button type="button" variant="secondary" onClick={() => setWeekStart(plan.thisWeek)}>{tr('This week')}</Button>
          )}
          {plan.weekStart >= plan.thisWeek && (
            <Button type="button" variant="secondary" startIcon={<Plus size={ICON_SIZE.control} />} onClick={() => setAdding(true)}>{addLabel}</Button>
          )}
        </div>
        <p role="status" ref={top} tabIndex={-1} className="week-plan-top">
          {tasksDoneLine(plan.tasksDone.planned, plan.tasksDone.done, plan.tasksDone.percent)}
          {plan.hours && <><br />{weekHoursLine(plan.hours)}</>}
        </p>
        {plan.hours && !plan.hours.perWeek && (
          <p><Link component={RouterLink} to="/settings/account#time">{tr('Set your hours a week')}</Link></p>
        )}
        {error && <ErrorMessage message={error} />}
        {planError && !adding && <ErrorMessage message={planError} />}
        {showLastWeek && (
          <Alert severity="info" icon={false} sx={{ mb: 2, '& .MuiAlert-message': { width: '100%' } }} data-testid="last-week-open">
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {lastWeek.length === 1 ? tr('1 item from last week is not done') : tr('{count} items from last week are not done', { count: lastWeek.length })}
            </Typography>
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', my: 0.5 }}>
              {lastWeek.length > 1 && (
                <Button variant="secondary" disabled={saving} onClick={() => void intoThisWeek(lastWeek)}>{tr('Plan all for this week')}</Button>
              )}
              <Button variant="text" onClick={() => {
                try {
                  localStorage.setItem(key, 'true');
                } catch {
                  // Storage unavailable: the line comes back next time.
                }
                setLeft(true);
                top.current?.focus();
              }}>{tr('Leave them')}</Button>
            </Stack>
            <ul className="week-plan-list">
              {lastWeek.map((item) => (
                <li key={keyOf(item)}>
                  <Typography variant="body2" component="span" sx={{ flex: '1 1 160px', overflowWrap: 'anywhere' }}>{item.title}</Typography>
                  <Button variant="text" disabled={saving} aria-label={tr('Plan for this week: {title}', { title: item.title })}
                    onClick={() => void intoThisWeek([item])}>{tr('Plan for this week')}</Button>
                </li>
              ))}
            </ul>
          </Alert>
        )}
        {groups.length === 0 ? (
          <EmptyState>{present
            ? tr('Nothing is planned for this week yet. Add what you want to work on, whatever its date.')
            : tr('Nothing is planned for that week.')}</EmptyState>
        ) : (
          groups.map((dream) => (
            <section key={dream.dreamId} aria-label={dream.dreamTitle}>
              <h3>{dream.dreamTitle}</h3>
              {dream.goals.map((goal) => (
                <div key={goal.goalId}>
                  <h4>{goal.goalTitle}</h4>
                  <ul className="week-plan-list">
                    {goal.rows.map((row) => (
                      <li key={keyOf(row)}>
                        {row.taskCount === 0 && (
                          <Checkbox
                            checked={row.status === 'COMPLETED'}
                            disabled={busyKey === keyOf(row)}
                            onChange={(event) => void toggle(row, event.target.checked)}
                            slotProps={{ input: { 'aria-label': tr('Mark {task} done', { task: row.title }) } }}
                          />
                        )}
                        <span className="week-plan-item">
                          {onOpen ? (
                            <button type="button" className="record-open" onClick={() => onOpen(row.kind, row.id)}>{row.title}</button>
                          ) : row.title}
                          <span className="week-plan-facts">
                            {[
                              row.kind === 'STEP' ? tr('Step') : '',
                              row.taskCount > 0 ? tr('{percent}% of its tasks done', { percent: row.progress }) : '',
                              row.status === 'NOT_STARTED' || row.status === 'COMPLETED' ? '' : workStatusLabels[row.status],
                              row.dueDate ? tr('Due {date}', { date: row.dueDate }) : '',
                            ].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <Chip size="small" label={row.planned ? tr('Planned') : tr('By due date')} />
                        {row.planned && row.status !== 'COMPLETED' && (
                          <span className="week-plan-actions">
                            <Button variant="text" disabled={saving} aria-label={tr('Take out of this week: {title}', { title: row.title })}
                              onClick={() => void move([itemOf(row)], '', tr('Taken out of this week: {title}', { title: row.title }))}>
                              {tr('Take out of this week')}
                            </Button>
                            <Button variant="text" disabled={saving} aria-label={tr('Next week: {title}', { title: row.title })}
                              onClick={() => void move([itemOf(row)], nextWeek, tr('Moved to the week of {date}: {title}', { date: nextWeek, title: row.title }))}>
                              {tr('Next week')}
                            </Button>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))
        )}
        {adding && (
          <AddToWeekDialog token={token} plan={plan} title={addLabel} saving={saving} error={planError} onClose={() => setAdding(false)}
            onAdd={(items) => {
              void planWeek(items, plan.weekStart, present
                ? items.length === 1 ? tr('Planned for this week: {title}', { title: items[0].title }) : tr('{count} items planned for this week.', { count: items.length })
                : tr('{count} items planned for the week of {date}.', { count: items.length, date: plan.weekStart }))
                .then((saved) => saved && setAdding(false));
            }} />
        )}
      </CardContent>
    </Card>
  );
}
