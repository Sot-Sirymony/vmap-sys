import { useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DailyPlanItem } from '../../types/vision';
import { MoveDatesDialog, type MoveDatesDialogProps } from '../move/MoveDatesDialog';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { SaveState, type SaveStatus } from '../common/SaveState';
import { CatchUpOverview, lateGoals, type LateGoal } from './CatchUpOverview';
import { FocusFullChoice } from './FocusFullChoice';
import { FOCUS_LIMIT } from './PlanMyDayDialog';
import { addDaysIso, dayText, itemKey, lateText, nextMondayIso } from './todayModel';

type Outcome = 'done' | 'focus' | 'moved' | 'archived' | 'skipped' | 'unchanged';
type Mode = 'choose' | 'move' | 'pick' | 'archive' | 'focusFull';

export type CatchUpActions = {
  /** Tick: Today's own Done with its 10-second Undo (D-71-04). Rejects when the server refuses. */
  onDone: (item: DailyPlanItem) => Promise<void>;
  /** Move to a date: Today's own Move with Undo. Rejects when the server refuses. */
  onMove: (item: DailyPlanItem, date: string) => Promise<void>;
  /** Saves the day's Focus (BR-71-06: at most three). */
  onSaveFocus: (items: { kind: 'STEP' | 'TASK'; id: number }[]) => Promise<void>;
  /** Archives the item (V29: no reason box). */
  onArchive: (item: DailyPlanItem) => Promise<void>;
  /** V102 (R-7): the question before archiving a step, with the number of its tasks. */
  archiveQuestion: (item: DailyPlanItem) => Promise<string>;
};

/**
 * V71 (FR-71-11, FR-71-12, BR-71-05, D-71-02, D-71-04): Catch up. The late
 * items one at a time, oldest first, with Done, Do today, Move, Archive and
 * Skip; nothing changes without a tap on that item, and Skip changes nothing.
 * V112 (FR-112-01 to FR-112-03): the next item comes only when the change is
 * saved; a refused change stays with its reason, and the summary counts only
 * what was saved. It ends with a short summary and Back to Today. Rule-based: no AI call
 * (BR-71-04). On a phone it fills the screen and its buttons stay in reach
 * (FR-71-20).
 * V112 (FR-112-17 to FR-112-21): with several late items it starts with one
 * line for each goal, where they can be moved together.
 */
export function CatchUpDialog({ today, items, focus, actions, moveWindow, onClose }: Readonly<{
  today: string;
  /** The late items when Catch up opened; the list does not change while sorting. */
  items: DailyPlanItem[];
  /** Today's Focus as it is now. */
  focus: DailyPlanItem[];
  actions: CatchUpActions;
  /** V112: what the window "Move dates" needs; without it there are no groups. */
  moveWindow?: Pick<MoveDatesDialogProps, 'token' | 'onChanged'>;
  onClose: () => void;
}>) {
  const goals = lateGoals(items);
  const grouped = Boolean(moveWindow) && (goals.length > 1 || (goals[0]?.items.length ?? 0) > 1);
  /** The items being sorted one by one; empty while the overview shows. */
  const [queue, setQueue] = useState<DailyPlanItem[]>(grouped ? [] : items);
  /** The items already sorted or skipped. */
  const [handled, setHandled] = useState<Set<string>>(new Set());
  const [moving, setMoving] = useState<{ goal: LateGoal } | { item: DailyPlanItem } | null>(null);
  /** The day the last Move asked for, for the window after a refusal. */
  const [asked, setAsked] = useState<string>();
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('choose');
  const [picked, setPicked] = useState(addDaysIso(today, 1));
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');
  /** Sends the refused change again. */
  const retry = useRef<() => void>(() => {});

  const item = queue[index];
  const left = goals
    .map((goal) => ({ ...goal, items: goal.items.filter((row) => !handled.has(itemKey(row))) }))
    .filter((goal) => goal.items.length > 0);
  const queueDone = index >= queue.length;
  const overview = grouped && queueDone && left.length > 0;
  const finished = queueDone && !overview;

  const markHandled = (rows: DailyPlanItem[]) => setHandled((current) => new Set([...current, ...rows.map(itemKey)]));

  const skipGoal = (goal: LateGoal) => {
    setOutcomes((current) => [...current, ...goal.items.map((): Outcome => 'skipped')]);
    markHandled(goal.items);
  };

  const oneByOne = (goal: LateGoal) => {
    setQueue(goal.items);
    setIndex(0);
  };

  const next = (outcome: Outcome) => {
    setOutcomes((current) => [...current, outcome]);
    markHandled([item]);
    setIndex((current) => current + 1);
    setMode('choose');
    setStatus('idle');
    setError('');
    setPicked(addDaysIso(today, 1));
  };

  const failed = (failure: unknown) => {
    setStatus('error');
    setError(failure instanceof Error ? tr(failure.message) : tr('Unable to save this.'));
  };

  /** Goes to the next item only after the change is saved (FR-112-01). */
  const save = async (outcome: Outcome, change: () => Promise<void>, again: () => void) => {
    retry.current = again;
    setStatus('saving');
    try {
      await change();
      next(outcome);
    } catch (failure) {
      failed(failure);
    }
  };

  const done = () => save('done', () => actions.onDone(item), () => void done());

  const move = (date: string) => {
    setAsked(date);
    return save('moved', () => actions.onMove(item, date), () => void move(date));
  };

  const doToday = async (replacing?: DailyPlanItem) => {
    const inFocus = focus.some((row) => itemKey(row) === itemKey(item));
    if (inFocus) {
      next('focus');
      return;
    }
    const kept = replacing ? focus.filter((row) => itemKey(row) !== itemKey(replacing)) : focus;
    if (kept.length >= FOCUS_LIMIT) {
      setMode('focusFull');
      return;
    }
    await save('focus', () => actions.onSaveFocus([...kept, { kind: item.kind, id: item.id }]),
      () => void doToday(replacing));
  };

  const archive = () => save('archived', () => actions.onArchive(item), () => void archive());

  /** V102 (FR-102-09): a task goes with one press, because Undo follows; a step is asked about with its tasks. */
  const startArchive = async () => {
    if (item.kind === 'TASK') {
      await archive();
      return;
    }
    setStatus('saving');
    try {
      setQuestion(await actions.archiveQuestion(item));
      setStatus('idle');
      setMode('archive');
    } catch (failure) {
      retry.current = () => void startArchive();
      failed(failure);
    }
  };

  const count = (outcome: Outcome) => outcomes.filter((value) => value === outcome).length;
  const busy = status === 'saving';

  let footer: React.ReactNode;
  if (overview) {
    footer = <Button variant="secondary" onClick={onClose}>{tr('Close')}</Button>;
  } else if (finished) {
    footer = <Button onClick={onClose}>{tr('Back to Today')}</Button>;
  } else if (mode === 'move') {
    footer = (
      <>
        <Button variant="text" disabled={busy} onClick={() => setMode('choose')}>{tr('Back')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => void move(addDaysIso(today, 1))}>{tr('Tomorrow')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => void move(nextMondayIso(today))}>{tr('Next week')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => setMode('pick')}>{tr('Pick a date')}</Button>
      </>
    );
  } else if (mode === 'pick') {
    footer = (
      <>
        <Button variant="text" disabled={busy} onClick={() => setMode('move')}>{tr('Back')}</Button>
        <Button disabled={busy || !picked} onClick={() => void move(picked)}>{tr('Move')}</Button>
      </>
    );
  } else if (mode === 'archive') {
    footer = (
      <>
        <Button variant="text" disabled={busy} onClick={() => setMode('choose')}>{tr('Cancel')}</Button>
        <Button variant="danger" disabled={busy} onClick={() => void archive()}>{tr('Archive')}</Button>
      </>
    );
  } else if (mode === 'focusFull') {
    footer = <Button variant="text" onClick={() => setMode('choose')}>{tr('Back')}</Button>;
  } else {
    footer = (
      <>
        <Button variant="text" disabled={busy} onClick={() => next(status === 'error' ? 'unchanged' : 'skipped')}>{tr('Skip')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => void startArchive()}>{tr('Archive')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => setMode('move')}>{tr('Move')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => void doToday()}>{tr('Do today')}</Button>
        <Button disabled={busy} onClick={() => void done()}>{tr('Done')}</Button>
      </>
    );
  }

  /** What a saved move in the window means here: those items are sorted. */
  const windowSaved: MoveDatesDialogProps['onSaved'] = (result) => {
    if (!moving) return;
    if ('item' in moving) {
      next('moved');
      return;
    }
    const moved = moving.goal.items.filter((row) => result.items.some((done) => done.kind === row.kind && done.id === row.id));
    setOutcomes((current) => [...current, ...moved.map((): Outcome => 'moved')]);
    markHandled(moved);
  };

  return (
    <Modal title={tr('Catch up')} onClose={onClose} footer={footer} fullScreenOnPhone>
      {moving && moveWindow && (
        <MoveDatesDialog {...moveWindow} today={today}
          target={'goal' in moving
            ? { kind: 'GOAL', id: moving.goal.goalId, title: moving.goal.title }
            : { kind: moving.item.kind, id: moving.item.id, title: moving.item.title }}
          initial={'goal' in moving ? { onlyLate: true } : { withChildren: false, toDate: asked }}
          onSaved={windowSaved} onClose={() => setMoving(null)} />
      )}
      {overview && (
        <CatchUpOverview goals={left} onSkip={skipGoal} onOneByOne={oneByOne}
          onTogether={(goal) => setMoving({ goal })} />
      )}
      {!overview && (finished ? (
        <Stack spacing={1.5} sx={{ pt: 1 }} role="status" data-testid="catch-up-summary">
          <Typography variant="body1">{tr('All sorted. Here is what changed:')}</Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            <li><Typography variant="body2">{tr('{count} done', { count: count('done') })}</Typography></li>
            <li><Typography variant="body2">{tr('{count} added to your focus', { count: count('focus') })}</Typography></li>
            <li><Typography variant="body2">{tr('{count} moved', { count: count('moved') })}</Typography></li>
            <li><Typography variant="body2">{tr('{count} archived', { count: count('archived') })}</Typography></li>
            <li><Typography variant="body2">{tr('{count} skipped', { count: count('skipped') })}</Typography></li>
            {count('unchanged') > 0 && (
              <li><Typography variant="body2">{tr('{count} not changed', { count: count('unchanged') })}</Typography></li>
            )}
          </Box>
        </Stack>
      ) : (
        <Stack spacing={1.5} sx={{ pt: 1 }} data-testid="catch-up-item">
          <Typography variant="caption" color="text.secondary" aria-live="polite">
            {tr('{n} of {total}', { n: index + 1, total: queue.length })}
          </Typography>
          <Box>
            <Typography variant="h6" component="h3" sx={{ overflowWrap: 'anywhere' }}>{item.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {item.kind === 'STEP' ? tr('Step') : tr('Task')} {item.code}
              {item.dreamTitle ? ` · ${item.dreamTitle}` : ''}
              {item.dueDate ? ` · ${lateText(item.dueDate, today)}` : ''}
            </Typography>
          </Box>
          {mode === 'choose' && (
            <Typography variant="body2">{tr('Did it, still doing it today, later, or not any more?')}</Typography>
          )}
          {mode === 'move' && <Typography variant="body2">{tr('Move it to when?')}</Typography>}
          {mode === 'pick' && (
            <TextField type="date" size="small" label={tr('New date')} value={picked}
              onChange={(event) => setPicked(event.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today } }} />
          )}
          {mode === 'archive' && (
            <Typography variant="body2">{question}</Typography>
          )}
          {mode === 'focusFull' && (
            <FocusFullChoice title={item.title} focus={focus} busy={busy}
              onReplace={(out) => void doToday(out)}
              onKeep={() => setMode('choose')} />
          )}
          <SaveState status={status} message={error} onRetry={() => retry.current()} />
          {moveWindow && (mode === 'move' || mode === 'pick') && (
            <Box>
              <Button variant="text" disabled={busy} onClick={() => setMoving({ item })}>
                {status === 'error' ? tr('Other ways to move') : tr('More choices…')}
              </Button>
            </Box>
          )}
          {mode === 'move' && item.dueDate && (
            <Typography variant="caption" color="text.secondary">
              {tr('Tomorrow is {date}; next week starts {monday}.', { date: dayText(addDaysIso(today, 1), 'short'), monday: dayText(nextMondayIso(today), 'short') })}
            </Typography>
          )}
        </Stack>
      ))}
    </Modal>
  );
}
