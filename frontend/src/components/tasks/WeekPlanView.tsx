import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import { getWeekPlan } from '../../api/taskApi';
import { tr } from '../../i18n/translate';
import { useStatusUndo } from '../../hooks/useStatusUndo';
import { addDays } from '../../utils/growthContent';
import { workStatusLabels } from '../../utils/enumLabels';
import { changeStatus } from '../../utils/statusChange';
import type { WeekPlan, WeekPlanTask, WorkStatus } from '../../types/vision';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { ICON_SIZE } from '../../design/sizes';

type Props = {
  token: string;
  /** Opens the task's record detail. */
  onOpen?: (taskId: number) => void;
  /** After a tick: the page reloads its tasks and may suggest finishing the step (rule 11). */
  onCompleted?: (taskId: number) => void;
  onChanged?: () => void;
};

type Group = { dreamId: number; dreamTitle: string; goals: { goalId: number; goalTitle: string; tasks: WeekPlanTask[] }[] };

/** Rows grouped by dream, then goal, in the server's order. */
function groupRows(tasks: WeekPlanTask[]): Group[] {
  const groups: Group[] = [];
  for (const task of tasks) {
    let dream = groups.find((group) => group.dreamId === task.dreamId);
    if (!dream) {
      dream = { dreamId: task.dreamId, dreamTitle: task.dreamTitle, goals: [] };
      groups.push(dream);
    }
    let goal = dream.goals.find((item) => item.goalId === task.goalId);
    if (!goal) {
      goal = { goalId: task.goalId, goalTitle: task.goalTitle, tasks: [] };
      dream.goals.push(goal);
    }
    goal.tasks.push(task);
  }
  return groups;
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
 */
export function WeekPlanView({ token, onOpen, onCompleted, onChanged }: Props) {
  const offerUndo = useStatusUndo(token);
  const [weekStart, setWeekStart] = useState<string | undefined>(undefined);
  const [plan, setPlan] = useState<WeekPlan | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  // The status each task had before it was ticked, for unticking.
  const before = useRef(new Map<number, WorkStatus>());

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

  function reloadAll() {
    void load(weekStart);
    onChanged?.();
  }

  async function setStatus(task: WeekPlanTask, next: WorkStatus) {
    setBusyId(task.id);
    setError('');
    try {
      const change = await changeStatus(token, 'TASK', task.id, next);
      await load(weekStart);
      onChanged?.();
      return { change };
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : tr('Unable to update task status.'));
      return null;
    } finally {
      setBusyId(null);
    }
  }

  async function toggle(task: WeekPlanTask, checked: boolean) {
    if (checked) {
      before.current.set(task.id, task.status);
      const saved = await setStatus(task, 'COMPLETED');
      if (saved) {
        offerUndo(tr('Marked "{title}" done.', { title: task.title }), saved.change, reloadAll);
        onCompleted?.(task.id);
      }
    } else {
      const previous = before.current.get(task.id);
      const next = previous && previous !== 'COMPLETED' ? previous : 'IN_PROGRESS';
      const saved = await setStatus(task, next);
      if (saved) offerUndo(tr('"{title}" is now {status}.', { title: task.title, status: workStatusLabels[next] }), saved.change, reloadAll);
    }
  }

  if (!plan) {
    return error ? <ErrorMessage message={error} /> : <Loading />;
  }
  const groups = groupRows(plan.tasks);
  return (
    <Card className="week-plan" component="section" aria-label={tr("This week's plan")}>
      <CardContent>
        <div className="list-controls">
          <IconButton aria-label={tr('Previous week')} onClick={() => setWeekStart(addDays(plan.weekStart, -7))}>
            <ChevronLeft size={ICON_SIZE.nav} aria-hidden="true" />
          </IconButton>
          <strong>{tr('Week of {date}', { date: plan.weekStart })}</strong>
          <IconButton aria-label={tr('Next week')} onClick={() => setWeekStart(addDays(plan.weekStart, 7))}>
            <ChevronRight size={ICON_SIZE.nav} aria-hidden="true" />
          </IconButton>
          {plan.weekStart !== plan.thisWeek && (
            <Button type="button" variant="secondary" onClick={() => setWeekStart(plan.thisWeek)}>{tr('This week')}</Button>
          )}
        </div>
        <p role="status">{tasksDoneLine(plan.tasksDone.planned, plan.tasksDone.done, plan.tasksDone.percent)}</p>
        {error && <ErrorMessage message={error} />}
        {plan.tasks.length === 0 ? (
          <p>{tr('No tasks planned for this week. Select tasks on Tasks and choose Plan for this week.')}</p>
        ) : (
          groups.map((dream) => (
            <section key={dream.dreamId} aria-label={dream.dreamTitle}>
              <h3>{dream.dreamTitle}</h3>
              {dream.goals.map((goal) => (
                <div key={goal.goalId}>
                  <h4>{goal.goalTitle}</h4>
                  <ul className="week-plan-list">
                    {goal.tasks.map((task) => (
                      <li key={task.id}>
                        <Checkbox
                          checked={task.status === 'COMPLETED'}
                          disabled={busyId === task.id}
                          onChange={(event) => void toggle(task, event.target.checked)}
                          slotProps={{ input: { 'aria-label': tr('Mark {task} done', { task: task.title }) } }}
                        />
                        {onOpen ? (
                          <button type="button" className="record-open" onClick={() => onOpen(task.id)}>{task.title}</button>
                        ) : task.title}
                        {task.dueDate && <span className="record-hint"> · {tr('Due {date}', { date: task.dueDate })}</span>}{' '}
                        <Chip size="small" label={task.reason === 'PLANNED' ? tr('Planned') : tr('By due date')} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))
        )}
        {plan.steps.length > 0 && (
          // Q-68-1: steps planned for the week, folded.
          <details>
            <summary>{tr('Steps planned this week ({n})', { n: plan.steps.length })}</summary>
            <ul className="week-plan-list">
              {plan.steps.map((step) => (
                <li key={step.id}>{step.title} <span className="record-hint">· {step.goalTitle}</span></li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
