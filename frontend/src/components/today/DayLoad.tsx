import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { savePlanCapacity } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { DailyPlanItem } from '../../types/vision';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { addDaysIso, itemKey, lowestPriorityFirst, nextMondayIso } from './todayModel';

/** Q-55-3, V76 (FR-76-34): the daily share is hours a week ÷ the days the user works, five until they choose. */
const WORKING_DAYS = 5;

type Props = {
  token: string;
  today: string;
  plannedHours: number;
  unestimated: number;
  dailyHours?: number | null;
  /** FR-55-08: Move some offers the Late and Due today items, never Focus. */
  movable: DailyPlanItem[];
  busy: Set<string>;
  onMove: (item: DailyPlanItem, to: string) => void;
  onHoursSaved: (dailyHours: number | null) => void;
};

/**
 * V55 (FR-55-08, BR-55-12): the day's load, from estimates and hours a week,
 * with no new input. Over the daily share it offers Move some (lowest
 * priority first, Tomorrow or Next week, each with Undo). With no hours a
 * week it asks for them, here, in one field.
 */
export function DayLoad({ token, today, plannedHours, unestimated, dailyHours, movable, busy, onMove, onHoursSaved }: Readonly<Props>) {
  const [moving, setMoving] = useState(false);
  const [settingHours, setSettingHours] = useState(false);
  const [hours, setHours] = useState('');
  const [error, setError] = useState('');
  if (plannedHours === 0 && unestimated === 0) return null;
  const over = dailyHours != null && dailyHours > 0 && plannedHours > dailyHours;
  const percent = dailyHours ? Math.min(100, Math.round((plannedHours / dailyHours) * 100)) : 0;

  const saveHours = () => {
    const value = Number(hours);
    if (!Number.isFinite(value) || value < 0.5 || value > 100) {
      setError(tr('Enter hours between 0.5 and 100.'));
      return;
    }
    setError('');
    savePlanCapacity(token, value)
      .then((saved) => {
        setSettingHours(false);
        onHoursSaved(Math.round((value / (saved?.workDays?.length || WORKING_DAYS)) * 10) / 10);
      })
      .catch((saveError: unknown) => setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.')));
  };

  return (
    <Box data-testid="day-load" sx={{ mt: 1 }}>
      <Typography variant="body2">
        {dailyHours
          ? tr('About {hours} h planned today · you have about {daily} h a day', { hours: plannedHours, daily: dailyHours })
          : tr('About {hours} h planned today', { hours: plannedHours })}
      </Typography>
      {dailyHours ? (
        <LinearProgress variant="determinate" value={percent} color={over ? 'warning' : 'primary'}
          sx={{ mt: 0.5, height: 4, borderRadius: '2px' }}
          aria-label={tr('{hours} of {daily} hours planned', { hours: plannedHours, daily: dailyHours })} />
      ) : null}
      {unestimated > 0 && (
        <Typography variant="caption" color="text.secondary" component="div">
          {tr(unestimated === 1 ? '1 item without an estimate' : '{count} items without an estimate', { count: unestimated })}
        </Typography>
      )}
      {over && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('More than you have today.')}</Typography>
          {movable.length > 0 && <Button variant="secondary" onClick={() => setMoving(true)}>{tr('Move some')}</Button>}
        </Box>
      )}
      {!dailyHours && !settingHours && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
          <Typography variant="caption" color="text.secondary">{tr('Set your hours a week to see if the day fits')}</Typography>
          <Button variant="text" onClick={() => setSettingHours(true)}>{tr('Set hours a week')}</Button>
        </Box>
      )}
      {settingHours && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mt: 1, flexWrap: 'wrap' }}>
          <TextField size="small" type="number" label={tr('Hours a week')} value={hours} autoFocus
            onChange={(event) => setHours(event.target.value)} sx={{ width: 140 }}
            slotProps={{ htmlInput: { min: 0.5, max: 100, step: 0.5 } }} error={Boolean(error)} helperText={error || ' '} />
          <Button onClick={saveHours}>{tr('Save')}</Button>
          <Button variant="text" onClick={() => setSettingHours(false)}>{tr('Cancel')}</Button>
        </Stack>
      )}
      {moving && (
        <Modal title={tr('Move some')} onClose={() => setMoving(false)}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            {tr('Lowest priority first. Your focus is not on this list.')}
          </Typography>
          {movable.length === 0 && <Alert severity="success">{tr('Nothing left to move.')}</Alert>}
          <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {[...movable].sort(lowestPriorityFirst).map((item) => (
              <Box component="li" key={itemKey(item)} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', py: 0.5 }}>
                <Typography variant="body2" sx={{ flex: 1, minWidth: 160, fontWeight: 600 }}>
                  {item.title}
                  {item.details?.estimatedHours ? ` · ${tr('{hours} h', { hours: Number(item.details.estimatedHours) })}` : ''}
                </Typography>
                <Button variant="text" disabled={busy.has(itemKey(item))} onClick={() => onMove(item, addDaysIso(today, 1))}
                  aria-label={tr('Move {title} to tomorrow', { title: item.title })}>{tr('Tomorrow')}</Button>
                <Button variant="text" disabled={busy.has(itemKey(item))} onClick={() => onMove(item, nextMondayIso(today))}
                  aria-label={tr('Move {title} to next week', { title: item.title })}>{tr('Next week')}</Button>
              </Box>
            ))}
          </Box>
        </Modal>
      )}
    </Box>
  );
}
