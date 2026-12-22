import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { savePlanCapacity } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { PlanCapacity, Weekday } from '../../types/vision';
import { useUndo } from './useUndo';

export const WEEKDAYS: { id: Weekday; label: string }[] = [
  { id: 'MON', label: 'Monday' }, { id: 'TUE', label: 'Tuesday' }, { id: 'WED', label: 'Wednesday' }, { id: 'THU', label: 'Thursday' },
  { id: 'FRI', label: 'Friday' }, { id: 'SAT', label: 'Saturday' }, { id: 'SUN', label: 'Sunday' },
];
const EVERY_DAY = WEEKDAYS.map((item) => item.id);
const WORK_WEEK = EVERY_DAY.slice(0, 5);
const same = (left: Weekday[], right: Weekday[]) => left.length === right.length && left.every((item) => right.includes(item));

/** The id of the hours field, for "I have more hours". */
export const HOURS_FIELD = 'plan-hours-a-week';

/**
 * V76 (FR-76-34): hours a week and the days to work on plans, one preference
 * for the whole account. Shown on When and in Account settings.
 */
export function PlanHours({ token, capacity, onSaved }: Readonly<{ token: string; capacity: PlanCapacity; onSaved: (capacity: PlanCapacity) => void }>) {
  const saved = capacity.hoursPerWeek ?? null;
  const days = capacity.workDays?.length ? capacity.workDays : WORK_WEEK;
  const [hours, setHours] = useState(saved === null ? '' : String(saved));
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState('');
  const undo = useUndo();
  const mode = choosing ? 'CHOSEN' : same(days, WORK_WEEK) ? 'WORK_WEEK' : same(days, EVERY_DAY) ? 'EVERY_DAY' : 'CHOSEN';

  async function save(nextHours: number | null, nextDays: Weekday[], undoing = false) {
    setError('');
    try {
      onSaved(await savePlanCapacity(token, nextHours, nextDays));
      setHours(nextHours === null ? '' : String(nextHours));
      if (undoing) {
        undo.clear();
        setChoosing(false);
      } else {
        undo.offerUndo(tr('Saved'), () => void save(saved, days, true));
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save your hours.'));
    }
  }

  function saveHours() {
    const value = hours.trim() === '' ? null : Number(hours);
    if (value !== null && !(value >= 0.5 && value <= 100)) {
      setError(tr('Enter hours between 0.5 and 100.'));
    } else if (value !== saved) {
      void save(value, days);
    } else {
      setError('');
    }
  }

  function chooseDays(next: string) {
    setChoosing(next === 'CHOSEN');
    const wanted = next === 'EVERY_DAY' ? EVERY_DAY : WORK_WEEK;
    if (next !== 'CHOSEN' && !same(days, wanted)) {
      void save(saved, wanted);
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 220px) minmax(0, 260px)' } }}>
        <TextField id={HOURS_FIELD} size="small" type="number" label={tr('Hours a week')} value={hours} error={Boolean(error)}
          slotProps={{ htmlInput: { min: 0.5, max: 100, step: 0.5 } }}
          onChange={(event) => setHours(event.target.value)} onBlur={saveHours}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              saveHours();
            }
          }} />
        <TextField select size="small" label={tr('Days you work on your plans')} value={mode} onChange={(event) => chooseDays(event.target.value)}>
          <MenuItem value="WORK_WEEK">{tr('Monday to Friday')}</MenuItem>
          <MenuItem value="EVERY_DAY">{tr('Every day')}</MenuItem>
          <MenuItem value="CHOSEN">{tr('Days I choose')}</MenuItem>
        </TextField>
      </Box>
      {mode === 'CHOSEN' && (
        <Box role="group" aria-label={tr('Days you work on your plans')} sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          {WEEKDAYS.map(({ id, label }) => {
            const on = days.includes(id);
            return (
              <Chip key={id} label={tr(label)} aria-pressed={on} variant={on ? 'filled' : 'outlined'} color={on ? 'primary' : 'default'}
                disabled={on && days.length === 1}
                onClick={() => {
                  setChoosing(true);
                  void save(saved, EVERY_DAY.filter((day) => (day === id ? !on : days.includes(day))));
                }} />
            );
          })}
        </Box>
      )}
      <Typography variant="caption" color="text.secondary">{tr('Used across VMS (Today, Build my plan). Saved to your account.')}</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {undo.offer && (
        <Alert severity="success" role="status" action={<MuiButton color="inherit" size="small" onClick={undo.offer.undo}>{tr('Undo')}</MuiButton>}>
          {undo.offer.message}
        </Alert>
      )}
    </Box>
  );
}
