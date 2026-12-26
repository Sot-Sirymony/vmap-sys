import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DailyPlanItem } from '../../types/vision';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { SaveState, type SaveStatus } from '../common/SaveState';
import { FocusFullChoice } from './FocusFullChoice';
import { FOCUS_LIMIT } from './PlanMyDayDialog';
import { addDaysIso, dayText, itemKey, lateText, nextMondayIso } from './todayModel';

type Outcome = 'done' | 'focus' | 'moved' | 'archived' | 'skipped';
type Mode = 'choose' | 'move' | 'pick' | 'archive' | 'focusFull';

export type CatchUpActions = {
  /** Tick: Today's own Done with its 10-second Undo (D-71-04). */
  onDone: (item: DailyPlanItem) => void;
  /** Move to a date: Today's own Move with Undo. */
  onMove: (item: DailyPlanItem, date: string) => void;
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
 * It ends with a short summary and Back to Today. Rule-based: no AI call
 * (BR-71-04). On a phone it fills the screen and its buttons stay in reach
 * (FR-71-20).
 */
export function CatchUpDialog({ today, items, focus, actions, onClose }: Readonly<{
  today: string;
  /** The late items when Catch up opened; the list does not change while sorting. */
  items: DailyPlanItem[];
  /** Today's Focus as it is now. */
  focus: DailyPlanItem[];
  actions: CatchUpActions;
  onClose: () => void;
}>) {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('choose');
  const [picked, setPicked] = useState(addDaysIso(today, 1));
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');
  const [archiving, setArchiving] = useState(false);

  const item = items[index];
  const finished = index >= items.length;

  const next = (outcome: Outcome) => {
    setOutcomes((current) => [...current, outcome]);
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

  const move = (date: string) => {
    actions.onMove(item, date);
    next('moved');
  };

  const doToday = async (replacing?: DailyPlanItem) => {
    setArchiving(false);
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
    setStatus('saving');
    try {
      await actions.onSaveFocus([...kept, { kind: item.kind, id: item.id }]);
      next('focus');
    } catch (failure) {
      failed(failure);
    }
  };

  const archive = async () => {
    setArchiving(true);
    setStatus('saving');
    try {
      await actions.onArchive(item);
      next('archived');
    } catch (failure) {
      failed(failure);
    }
  };

  /** V102 (FR-102-09): a task goes with one press, because Undo follows; a step is asked about with its tasks. */
  const startArchive = async () => {
    if (item.kind === 'TASK') {
      await archive();
      return;
    }
    setStatus('saving');
    setQuestion(await actions.archiveQuestion(item));
    setStatus('idle');
    setMode('archive');
  };

  const count = (outcome: Outcome) => outcomes.filter((value) => value === outcome).length;
  const busy = status === 'saving';

  let footer: React.ReactNode;
  if (finished) {
    footer = <Button onClick={onClose}>{tr('Back to Today')}</Button>;
  } else if (mode === 'move') {
    footer = (
      <>
        <Button variant="text" onClick={() => setMode('choose')}>{tr('Back')}</Button>
        <Button variant="secondary" onClick={() => move(addDaysIso(today, 1))}>{tr('Tomorrow')}</Button>
        <Button variant="secondary" onClick={() => move(nextMondayIso(today))}>{tr('Next week')}</Button>
        <Button variant="secondary" onClick={() => setMode('pick')}>{tr('Pick a date')}</Button>
      </>
    );
  } else if (mode === 'pick') {
    footer = (
      <>
        <Button variant="text" onClick={() => setMode('move')}>{tr('Back')}</Button>
        <Button disabled={!picked} onClick={() => move(picked)}>{tr('Move')}</Button>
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
        <Button variant="text" disabled={busy} onClick={() => next('skipped')}>{tr('Skip')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => void startArchive()}>{tr('Archive')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => setMode('move')}>{tr('Move')}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => void doToday()}>{tr('Do today')}</Button>
        <Button disabled={busy} onClick={() => {
          actions.onDone(item);
          next('done');
        }}>{tr('Done')}</Button>
      </>
    );
  }

  return (
    <Modal title={tr('Catch up')} onClose={onClose} footer={footer} fullScreenOnPhone>
      {finished ? (
        <Stack spacing={1.5} sx={{ pt: 1 }} role="status" data-testid="catch-up-summary">
          <Typography variant="body1">{tr('All sorted. Here is what changed:')}</Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            <li><Typography variant="body2">{tr('{count} done', { count: count('done') })}</Typography></li>
            <li><Typography variant="body2">{tr('{count} added to your focus', { count: count('focus') })}</Typography></li>
            <li><Typography variant="body2">{tr('{count} moved', { count: count('moved') })}</Typography></li>
            <li><Typography variant="body2">{tr('{count} archived', { count: count('archived') })}</Typography></li>
            <li><Typography variant="body2">{tr('{count} skipped', { count: count('skipped') })}</Typography></li>
          </Box>
        </Stack>
      ) : (
        <Stack spacing={1.5} sx={{ pt: 1 }} data-testid="catch-up-item">
          <Typography variant="caption" color="text.secondary" aria-live="polite">
            {tr('{n} of {total}', { n: index + 1, total: items.length })}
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
          <SaveState status={status} message={error} onRetry={() => (archiving ? void archive() : void doToday())} />
          {mode === 'move' && item.dueDate && (
            <Typography variant="caption" color="text.secondary">
              {tr('Tomorrow is {date}; next week starts {monday}.', { date: dayText(addDaysIso(today, 1), 'short'), monday: dayText(nextMondayIso(today), 'short') })}
            </Typography>
          )}
        </Stack>
      )}
    </Modal>
  );
}
