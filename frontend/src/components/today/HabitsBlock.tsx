import { useState, type FormEvent } from 'react';
import { Flame, MoreHorizontal } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Checkbox from '@mui/material/Checkbox';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { archiveHabit, createHabit, restoreHabit, setHabitChecked } from '../../api/habitApi';
import { useToast } from '../../context/ToastContext';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import type { Habit } from '../../types/vision';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { FormError } from '../common/FormError';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { addDaysIso, dayText } from './todayModel';
import { UNDO_MS } from './useTodayDay';
import { ICON_SIZE } from '../../design/sizes';
import { useSaveNumber } from '../../hooks/useSaveNumber';
import { failureText } from '../../utils/formErrors';

const MAX_HABITS = 3;

/** FR-52-15: the last seven days as dots, with text for screen readers. */
function WeekDots({ days, date }: Readonly<{ days: boolean[]; date: string }>) {
  const labels = days.map((kept, index) => {
    const day = dayText(addDaysIso(date, index - days.length + 1), 'short');
    return `${day}: ${kept ? tr('kept') : tr('not kept')}`;
  });
  return (
    <Box component="span" className="week-dots" role="img" aria-label={tr('Last 7 days: {days}', { days: labels.join(', ') })}
      sx={{ display: 'inline-flex', gap: '3px' }}>
      {days.map((kept, index) => (
        <Box key={index} component="span" aria-hidden title={labels[index]}
          sx={{ width: 8, height: 8, borderRadius: '50%', border: 1, borderColor: 'primary.main', bgcolor: kept ? 'primary.main' : 'transparent' }} />
      ))}
    </Box>
  );
}

/**
 * V52 (FR-52-15): up to three habits (BRD 8 FR-13). A 44 px tick, the streak
 * and the week as dots; archive is behind ⋯ with a confirm and Undo.
 */
export function HabitsBlock({ token, date, habits, initialName = '', onChanged }: Readonly<{
  token: string; date: string; habits: Habit[]; initialName?: string; onChanged: () => void;
}>) {
  const { showToast } = useToast();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');
  const saveNumber = useSaveNumber();
  const [menu, setMenu] = useState<{ anchor: HTMLElement; habit: Habit } | null>(null);
  const [confirm, setConfirm] = useState<Habit | null>(null);
  const dialog = useDialogAction({ keepsText: false });
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  async function run(action: () => Promise<unknown>) {
    setError('');
    try {
      await action();
      onChanged();
    } catch (actionError) {
      setError(failureText(actionError, tr('Unable to save this.')));
    }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    void run(async () => {
      await createHabit(token, date, name.trim(), saveNumber.of());
      saveNumber.renew();
      setName('');
    });
  }

  function closeConfirm() {
    dialog.close();
    setConfirm(null);
  }

  function archive(habit: Habit) {
    void dialog.run(() => archiveHabit(token, habit.id), tr('Unable to save this.')).then((archived) => {
      if (!archived) return;
      setConfirm(null);
      onChanged();
      showToast(tr('Archived {name}.', { name: habit.name }), {
        duration: UNDO_MS,
        action: { label: tr('Undo'), onClick: () => void run(() => restoreHabit(token, habit.id)) },
      });
    });
  }

  return (
    <Card component="section" aria-label={tr('Habits')}>
      <CardHeader title={tr('Habits')} subheader={tr('Up to {count} disciplines you want to keep every day', { count: MAX_HABITS })} />
      <CardContent>
        <Stack spacing={1}>
          {error && <Alert severity="error">{error}</Alert>}
          {habits.map((habit) => {
            const isChecked = checked[habit.id] ?? habit.checkedOnDate;
            return (
              <Box key={habit.id} className="habit-row" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Checkbox
                  checked={isChecked}
                  sx={{ width: 44, height: 44 }}
                  onChange={(event) => {
                    const next = event.target.checked;
                    setChecked((current) => ({ ...current, [habit.id]: next }));
                    void run(() => setHabitChecked(token, habit.id, date, next)).finally(() =>
                      setChecked((current) => {
                        const copy = { ...current };
                        delete copy[habit.id];
                        return copy;
                      }));
                  }}
                  slotProps={{ input: { 'aria-label': habit.name } }}
                />
                <Typography className="habit-row__name" variant="body2" sx={{ flex: 1, minWidth: '8rem' }}>{habit.name}</Typography>
                {habit.lastSevenDays && <WeekDots days={habit.lastSevenDays} date={date} />}
                <Box className="habit-row__streak" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Flame size={ICON_SIZE.inline} aria-hidden />
                  <Typography variant="caption">
                    {tr(habit.currentStreak === 1 ? '{count} day' : '{count} days', { count: habit.currentStreak })}
                  </Typography>
                </Box>
                <IconButton className="habit-row__more" aria-label={tr('More actions for {title}', { title: habit.name })} sx={{ width: 44, height: 44 }}
                  onClick={(event) => setMenu({ anchor: event.currentTarget, habit })}>
                  <MoreHorizontal size={ICON_SIZE.control} />
                </IconButton>
              </Box>
            );
          })}
          {habits.length === 0 && <EmptyState>{tr('No habits yet. Add the first one below.')}</EmptyState>}
          {habits.length < MAX_HABITS && (
            <Box component="form" onSubmit={add} sx={{ display: 'flex', gap: 1 }}>
              <Box sx={{ flex: 1 }}>
                <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={tr('New habit')} aria-label={tr('New habit')} />
              </Box>
              <Button type="submit" variant="secondary" disabled={!name.trim()}>{tr('Add')}</Button>
            </Box>
          )}
        </Stack>
      </CardContent>
      <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={() => setMenu(null)}>
        <MenuItem onClick={() => {
          setConfirm(menu?.habit ?? null);
          setMenu(null);
        }}>{tr('Archive')}</MenuItem>
      </Menu>
      {confirm && (
        <Modal title={tr('Archive {name}?', { name: confirm.name })} locked={dialog.locked} onClose={closeConfirm}>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2">{tr('Its history is kept.')}</Typography>
            <FormError failure={dialog.failure} slow={dialog.slow} />
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
              <Button variant="secondary" disabled={dialog.locked} onClick={closeConfirm}>{tr('Cancel')}</Button>
              <Button disabled={dialog.running} onClick={() => archive(confirm)}>{dialog.running ? tr('Archiving...') : tr('Archive')}</Button>
            </Stack>
          </Stack>
        </Modal>
      )}
    </Card>
  );
}
