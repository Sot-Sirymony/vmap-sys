import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { UNDO_IN_WINDOW } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { DailyPlanItem } from '../../types/vision';
import { EmptyState } from '../common/EmptyState';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { TodayRow } from './TodayRow';
import { addDaysIso, dayFill, dayText, dueOn, hoursOf, itemKey } from './todayModel';
import { useTodayDay } from './useTodayDay';

/**
 * V52 (FR-52-19): a look at what is due on a coming day, read only apart from
 * Move on each row. Late items are not repeated here: they are on Today.
 * V111 (FR-111-15, FR-111-16): any day of the strip, with its hours, how many
 * items have no estimate, and whether it is a working day.
 */
export function DayPanel({ token, date, today, userName, onOpen, onChanged }: Readonly<{
  token: string; date: string; today: string; userName?: string; onOpen: (item: DailyPlanItem) => void;
  /** An item was moved, or the move was undone: the page under the panel counts again. */
  onChanged?: () => void;
}>) {
  const [said, setSaid] = useState<{ line: string; undo?: () => void }>({ line: '' });
  const day = useTodayDay(token, date, onChanged, (line, undo) => setSaid({ line, undo }));
  if (day.loadError) return <ErrorMessage message={day.loadError} onRetry={() => void day.load()} />;
  if (!day.plan) return <Loading />;
  const items = dueOn(day.groups, date);
  const { plannedHours, unestimated } = hoursOf(items);
  const workDay = day.plan.dayHours?.workDay ?? true;
  const fill = items.length > 0 ? [
    dayFill({ plannedHours, workDay }, day.plan.load?.dailyHours),
    unestimated > 0 ? tr(unestimated === 1 ? '1 item without an estimate' : '{count} items without an estimate', { count: unestimated }) : '',
  ].filter(Boolean).join(' · ') : '';
  return (
    <Box>
      <Typography variant="body2" color="text.secondary">
        {workDay ? dayText(date, true) : tr('{day} · not a working day', { day: dayText(date, true) })}
      </Typography>
      <Typography variant="body2" sx={{ mb: 1 }} aria-live="polite" data-testid="day-hours">{fill}</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="body2" role="status">{said.line}</Typography>
        {said.undo && (
          <Button sx={{ minHeight: 44 }} data-undo={UNDO_IN_WINDOW} onClick={() => {
            said.undo?.();
            setSaid({ line: '' });
          }}>{tr('Undo')}</Button>
        )}
      </Box>
      {items.length === 0 ? (
        <EmptyState>{date === addDaysIso(today, 1) ? tr('Nothing is due tomorrow.') : tr('Nothing is due that day.')}</EmptyState>
      ) : (
        <Box component="ul" sx={{ m: 0, p: 0 }} data-testid="tomorrow-list" data-keep-list="day">
          {items.map((item) => (
            <TodayRow key={itemKey(item)} item={item} today={date} earliest={today} userName={userName} moveOnly
              busy={day.busy.has(itemKey(item))} error={day.rowErrors[itemKey(item)]}
              onDone={day.complete} onStart={day.start} onMove={day.move} onMoveInDialog={day.moveInDialog} onBlocked={() => undefined} onOpen={onOpen} />
          ))}
        </Box>
      )}
    </Box>
  );
}
