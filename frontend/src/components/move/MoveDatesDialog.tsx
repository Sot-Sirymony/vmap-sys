import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import Typography from '@mui/material/Typography';
import {
  moveDates, previewDateMove,
  type DateMoveRequest, type DateMoveResult, type MoveConflict, type MoveKind, type MoveRef,
} from '../../api/dateMoveApi';
import { shortDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import { addDaysIso, daysBetween, nextMondayIso } from '../today/todayModel';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { daysText, moveSentence } from './moveText';
import { useUndoableMove } from './useUndoableMove';

export type MoveTarget = { kind: MoveKind; id: number; title: string };

type How = 'tomorrow' | 'monday' | 'week' | 'twoWeeks' | 'pick';

const HOW: [How, string][] = [
  ['tomorrow', 'Tomorrow'], ['monday', 'Next Monday'], ['week', '1 week later'], ['twoWeeks', '2 weeks later'], ['pick', 'Pick a date'],
];

const REASONS = { FINISHED: 'finished', NO_DATE: 'no date', NOT_LATE: 'not late' } as const;

export type MoveDatesDialogProps = Readonly<{
  token: string;
  /** Today as yyyy-MM-dd. */
  today: string;
  target: MoveTarget;
  /** What the window starts with; a person can change each choice. */
  initial?: { withChildren?: boolean; onlyLate?: boolean; toDate?: string };
  onClose: () => void;
  /** Called after a save and after its Undo, to read the page again. */
  onChanged: () => unknown;
  /** Called once a move is saved; may answer with what to run after its Undo. */
  onSaved?: (result: DateMoveResult) => Promise<(() => unknown) | void> | (() => unknown) | void;
}>;

/**
 * V112 (FR-112-09 to FR-112-15): one window to move the dates of a dream,
 * goal, step or task: what, how far, and the result in one sentence before
 * anything is saved. A date that does not fit is named, with ways on. One Undo
 * brings every date back. It fills a phone's screen and works with the keyboard.
 */
export function MoveDatesDialog({ token, today, target, initial, onClose, onChanged, onSaved }: MoveDatesDialogProps) {
  const isTask = target.kind === 'TASK';
  const [withChildren, setWithChildren] = useState(initial?.withChildren ?? !isTask);
  const [onlyLate, setOnlyLate] = useState(initial?.onlyLate ?? false);
  const [how, setHow] = useState<How>(initial?.toDate ? 'pick' : 'week');
  const [picked, setPicked] = useState(initial?.toDate ?? addDaysIso(today, 1));
  const [include, setInclude] = useState<MoveRef[]>([]);
  const [extend, setExtend] = useState<MoveRef[]>([]);
  const [preview, setPreview] = useState<DateMoveResult | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const announce = useUndoableMove(token);

  const distance: Pick<DateMoveRequest, 'days' | 'toDate' | 'anchorItem'> = {
    tomorrow: { toDate: addDaysIso(today, 1), anchorItem: false },
    monday: { toDate: nextMondayIso(today), anchorItem: false },
    week: { days: 7, anchorItem: false },
    twoWeeks: { days: 14, anchorItem: false },
    pick: { toDate: picked, anchorItem: true },
  }[how];
  const request: DateMoveRequest = {
    kind: target.kind, id: target.id, withChildren: !isTask && withChildren, ...distance, onlyLate, include, extend,
  };
  const asked = JSON.stringify(request);
  const ready = how !== 'pick' || /^\d{4}-\d{2}-\d{2}$/.test(picked);

  useEffect(() => {
    if (!ready) return undefined;
    let current = true;
    setPreview(null);
    setError('');
    previewDateMove(token, JSON.parse(asked) as DateMoveRequest)
      .then((result) => { if (current) setPreview(result); })
      .catch((failure: unknown) => {
        if (current) setError(failure instanceof Error ? tr(failure.message) : tr('Unable to save this.'));
      });
    return () => { current = false; };
  }, [token, asked, ready]);

  /** A new choice starts without the answers given to the last one. */
  const choose = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setInclude([]);
    setExtend([]);
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const result = await moveDates(token, request);
      if (!result.saved) {
        setPreview(result);
        return;
      }
      const undone = await onSaved?.(result);
      const count = result.items.length;
      announce(result, count === 1 ? tr('Moved 1 item.') : tr('Moved {count} items.', { count }), async () => {
        await undone?.();
        await onChanged();
      });
      onClose();
      await onChanged();
    } catch (failure) {
      setError(failure instanceof Error ? tr(failure.message) : tr('That date could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const count = preview?.items.length ?? 0;
  const blocked = preview?.conflicts.some((conflict) => conflict.blocking) ?? false;

  const conflictLine = (conflict: MoveConflict) => {
    const { parent, child } = conflict;
    const over = daysText(daysBetween(parent.endDate, child.endDate));
    return (
      <Alert key={`${parent.kind}-${parent.id}`} severity={conflict.blocking ? 'error' : 'warning'} data-testid="move-conflict">
        <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
          {tr('“{child}” would end {date}, {days} after the end of “{parent}” ({parentDate}).', {
            child: child.title, date: shortDate(child.endDate), days: over, parent: parent.title,
            parentDate: shortDate(parent.endDate),
          })}
          {conflict.fixedSchedule && ` ${tr('“{parent}” has a fixed date, which is not changed.', { parent: parent.title })}`}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
          {conflict.blocking && conflict.canInclude && (
            <Button variant="secondary" onClick={() => setInclude((refs) => [...refs, { kind: child.kind, id: child.id }])}>
              {tr('Move it too')}
            </Button>
          )}
          {conflict.canExtend && (
            <Button variant="secondary" onClick={() => setExtend((refs) => [...refs, { kind: parent.kind, id: parent.id }])}>
              {tr('Extend “{parent}” to {date}', { parent: parent.title, date: shortDate(child.endDate) })}
            </Button>
          )}
          <Button variant="text" onClick={() => choose(setHow)('pick')}>{tr('Choose another date')}</Button>
        </Box>
      </Alert>
    );
  };

  const moveLabel = count === 1 ? tr('Move 1 item') : tr('Move {count} items', { count });

  return (
    <Modal
      title={tr('Move {title}', { title: target.title })}
      onClose={onClose}
      locked={saving}
      fullScreenOnPhone
      footer={(
        <>
          <Button variant="secondary" disabled={saving} onClick={onClose}>{tr('Cancel')}</Button>
          <Button disabled={saving || count === 0 || blocked} onClick={() => void save()}>
            {saving ? tr('Moving...') : moveLabel}
          </Button>
        </>
      )}
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        {!isTask && (
          <RadioGroup aria-label={tr('What')} value={withChildren ? 'all' : 'one'}
            onChange={(event) => choose(setWithChildren)(event.target.value === 'all')}>
            <FormControlLabel value="all" control={<Radio />} label={tr('This and everything under it')} />
            <FormControlLabel value="one" control={<Radio />} label={tr('Only this')} />
          </RadioGroup>
        )}
        <Box>
          <Typography variant="subtitle2" component="h3" id="move-how">{tr('How far')}</Typography>
          <Box role="group" aria-labelledby="move-how" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
            {HOW.map(([value, label]) => (
              <ToggleButton key={value} value={value} size="small" selected={how === value} sx={{ minHeight: 44, textTransform: 'none' }}
                onChange={() => choose(setHow)(value)}>
                {tr(label)}
              </ToggleButton>
            ))}
          </Box>
        </Box>
        {how === 'pick' && (
          <TextField type="date" size="small" label={tr('New date')} value={picked}
            onChange={(event) => choose(setPicked)(event.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: '2000-01-01', max: '2100-12-31' } }} />
        )}
        <FormControlLabel label={tr('Only what is late')}
          control={<Checkbox checked={onlyLate} onChange={(event) => choose(setOnlyLate)(event.target.checked)} />} />
        {error && <Alert severity="error">{error}</Alert>}
        <Box role="status" data-testid="move-result">
          {!preview && !error && <Typography variant="body2" color="text.secondary">{tr('Working out the new dates…')}</Typography>}
          {preview && count === 0 && <Typography variant="body2">{tr('Nothing would move.')}</Typography>}
          {preview && count > 0 && (
            <Typography variant="body1">
              {moveSentence(preview.items, preview.days)}
              {preview.lastDay && ` ${tr('The last day becomes {date}.', { date: shortDate(preview.lastDay) })}`}
            </Typography>
          )}
        </Box>
        {preview?.commitmentStartDate && (
          <Typography variant="body2" color="text.secondary">
            {tr('Its 30-day commitment start date ({date}) does not move.', { date: shortDate(preview.commitmentStartDate) })}
          </Typography>
        )}
        {preview?.conflicts.map(conflictLine)}
        {preview && (count > 0 || preview.leftOut.length > 0) && (
          <Box>
            <Button variant="text" aria-expanded={showAll} onClick={() => setShowAll((open) => !open)}>
              {showAll ? tr('Hide the dates') : tr('Show all dates')}
            </Button>
            {showAll && (
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {preview.items.map((item) => (
                  <Typography component="li" variant="body2" key={`${item.kind}-${item.id}`} sx={{ overflowWrap: 'anywhere' }}>
                    {item.title}: {item.fromEnd ? shortDate(item.fromEnd) : '—'} → {item.toEnd ? shortDate(item.toEnd) : '—'}
                    {item.toStart && ` (${tr('starts {date}', { date: shortDate(item.toStart) })})`}
                  </Typography>
                ))}
                {preview.leftOut.map((item) => (
                  <Typography component="li" variant="body2" color="text.secondary" key={`${item.kind}-${item.id}`}
                    sx={{ overflowWrap: 'anywhere' }}>
                    {item.title}: {tr('stays ({reason})', { reason: tr(REASONS[item.reason]) })}
                  </Typography>
                ))}
              </Box>
            )}
          </Box>
        )}
      </Stack>
    </Modal>
  );
}
