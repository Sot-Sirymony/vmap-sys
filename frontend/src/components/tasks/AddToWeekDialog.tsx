import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { listDreams } from '../../api/dreamApi';
import { listGoals } from '../../api/goalApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import { tr } from '../../i18n/translate';
import type { Dream, Goal, TaskItem, VisionStep, WeekPlan } from '../../types/vision';
import { localDateIso } from '../../utils/localDate';
import { inViewOnly } from '../../utils/visibility';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { ErrorMessage } from '../common/ErrorMessage';
import { FormError } from '../common/FormError';
import { Loading } from '../common/Loading';
import { Modal, PHONE_QUERY } from '../common/Modal';
import { dayText, lateText } from '../today/todayModel';
import type { WeekItem } from '../../hooks/usePlanWeek';

export type WeekCandidate = WeekItem & { due: string; dreamId: number; dreamTitle: string; under: string };

/** More rows than this are found by searching or by dream, so the list stays quick. */
export const SHOWN = 50;

/**
 * V111 (FR-111-18): the open tasks and steps in view that are not in the week yet: by the week they are planned for,
 * or by their due date. Late first and then by due date is one order: the earliest date first, no date last.
 */
export function weekCandidates(records: { tasks: TaskItem[]; steps: VisionStep[]; goals: Goal[]; dreams: Dream[] }, plan: WeekPlan): WeekCandidate[] {
  const goals = new Map(records.goals.map((goal) => [goal.id, goal]));
  const dreams = new Map(records.dreams.filter((dream) => !dream.archived).map((dream) => [dream.id, dream]));
  const steps = new Map(records.steps.map((step) => [step.id, step]));
  const taken = new Set([...plan.tasks.map((task) => `TASK-${task.id}`), ...plan.steps.map((step) => `STEP-${step.id}`)]);
  const candidate = (kind: 'STEP' | 'TASK', record: TaskItem | VisionStep, step: VisionStep | undefined, due?: string | null): WeekCandidate | null => {
    const goal = step && goals.get(step.goalId);
    const dream = goal && dreams.get(goal.dreamId);
    if (!dream || record.archived || record.status === 'COMPLETED' || taken.has(`${kind}-${record.id}`)) return null;
    return {
      kind, id: record.id, title: record.title, from: record.plannedWeek ?? '', due: due ?? '',
      dreamId: dream.id, dreamTitle: dream.title, under: kind === 'TASK' ? step!.title : goal.title,
    };
  };
  return [
    ...inViewOnly(records.tasks).map((task) => candidate('TASK', task, steps.get(task.stepId), task.dueDate)),
    ...inViewOnly(records.steps).map((step) => candidate('STEP', step, step, step.targetDate)),
  ].filter((row): row is WeekCandidate => row !== null)
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || a.title.localeCompare(b.title));
}

/** V111 (FR-111-18, FR-111-23): Add to this week, or to a coming one: search, choose by dream, take several at once. */
export function AddToWeekDialog({ token, plan, title, saving, error, onAdd, onClose }: Readonly<{
  token: string; plan: WeekPlan; title: string; saving: boolean; error?: string;
  onAdd: (items: WeekItem[]) => void; onClose: () => void;
}>) {
  const phone = useMediaQuery(PHONE_QUERY);
  const today = localDateIso();
  const [rows, setRows] = useState<WeekCandidate[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [dreamId, setDreamId] = useState('');
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    let current = true;
    setLoadError('');
    Promise.all([listTasks(token), listSteps(token), listGoals(token), listDreams(token)])
      .then(([tasks, steps, goals, dreams]) => current && setRows(weekCandidates({ tasks, steps, goals, dreams }, plan)))
      .catch((failure: unknown) => current && setLoadError(failure instanceof Error ? tr(failure.message) : tr('Unable to load your tasks.')));
    return () => {
      current = false;
    };
  }, [token, plan, attempt]);

  const dreams = useMemo(() => [...new Map((rows ?? []).map((row) => [row.dreamId, row.dreamTitle]))], [rows]);
  const words = search.trim().toLowerCase();
  const found = (rows ?? []).filter((row) => (!dreamId || String(row.dreamId) === dreamId)
    && (!words || `${row.title} ${row.under}`.toLowerCase().includes(words)));
  const keyOf = (row: WeekItem) => `${row.kind}-${row.id}`;
  const chosen = (rows ?? []).filter((row) => picked.includes(keyOf(row)));

  return (
    <Modal title={title} onClose={onClose} fullScreenOnPhone locked={saving} footer={(
      <>
        <Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
        <Button disabled={saving || chosen.length === 0} onClick={() => onAdd(chosen)}>
          {chosen.length === 0 ? tr('Add') : tr('Add {count}', { count: chosen.length })}
        </Button>
      </>
    )}>
      {loadError && <ErrorMessage message={loadError} onRetry={() => setAttempt((value) => value + 1)} />}
      {!rows && !loadError && <Loading />}
      {rows && rows.length === 0 && <EmptyState>{tr('Every open task and step is in this week already.')}</EmptyState>}
      {rows && rows.length > 0 && (
        <Stack spacing={1.5} sx={{ pt: 1 }}>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <TextField size="small" type="search" label={tr('Search')} value={search} autoFocus={!phone} sx={{ flex: '1 1 180px' }}
              onChange={(event) => setSearch(event.target.value)} />
            {dreams.length > 1 && (
              <TextField size="small" select label={tr('Dream')} value={dreamId} sx={{ flex: '1 1 180px', minWidth: 0 }}
                onChange={(event) => setDreamId(event.target.value)}>
                <MenuItem value="">{tr('All dreams')}</MenuItem>
                {dreams.map(([id, name]) => <MenuItem key={id} value={String(id)}>{name}</MenuItem>)}
              </TextField>
            )}
          </Box>
          <Typography variant="caption" color="text.secondary" role="status">
            {found.length > SHOWN
              ? tr('Showing {shown} of {count}. Search to find the others.', { shown: SHOWN, count: found.length })
              : tr('{count} open items', { count: found.length })}
          </Typography>
          <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }} data-testid="week-candidates">
            {found.slice(0, SHOWN).map((row) => {
              const key = keyOf(row);
              const on = picked.includes(key);
              const late = row.due && row.due < today ? lateText(row.due, today) : '';
              return (
                <li key={key}>
                  <FormControlLabel sx={{ display: 'flex', minHeight: 44, mr: 0 }}
                    control={<Checkbox checked={on} onChange={() => setPicked(on ? picked.filter((other) => other !== key) : [...picked, key])} />}
                    label={(
                      <Box sx={{ py: 0.5 }}>
                        <Typography variant="body2" component="span" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{row.title}</Typography>
                        <Typography variant="caption" color="text.secondary" component="div">
                          {[
                            row.kind === 'STEP' ? tr('Step') : tr('Task'),
                            late || (row.due ? tr('Due {date}', { date: dayText(row.due, 'short') }) : tr('No date')),
                            row.from ? tr('Planned for the week of {date}', { date: dayText(row.from, 'short') }) : '',
                            row.dreamTitle,
                          ].filter(Boolean).join(' · ')}
                        </Typography>
                      </Box>
                    )} />
                </li>
              );
            })}
          </Box>
          {error && <FormError failure={error} />}
        </Stack>
      )}
    </Modal>
  );
}
