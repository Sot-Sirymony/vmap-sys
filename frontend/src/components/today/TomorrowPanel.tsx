import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DailyPlanItem } from '../../types/vision';
import { EmptyState } from '../common/EmptyState';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { TodayRow } from './TodayRow';
import { addDaysIso, dayText, itemKey } from './todayModel';
import { useTodayDay } from './useTodayDay';

/**
 * V52 (FR-52-19): a look at what is due tomorrow, read only apart from Move
 * on each row. Late items are not repeated here: they are on Today.
 */
export function TomorrowPanel({ token, today, userName, onOpen }: Readonly<{
  token: string; today: string; userName?: string; onOpen: (item: DailyPlanItem) => void;
}>) {
  const tomorrow = addDaysIso(today, 1);
  const day = useTodayDay(token, tomorrow);
  if (day.loadError) return <ErrorMessage message={day.loadError} onRetry={() => void day.load()} />;
  if (!day.plan) return <Loading />;
  const items = day.groups.dueToday;
  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{dayText(tomorrow, true)}</Typography>
      {items.length === 0 ? <EmptyState>{tr('Nothing is due tomorrow.')}</EmptyState> : (
        <Box component="ul" sx={{ m: 0, p: 0 }} data-testid="tomorrow-list">
          {items.map((item) => (
            <TodayRow key={itemKey(item)} item={item} today={tomorrow} userName={userName} moveOnly
              busy={day.busy.has(itemKey(item))} error={day.rowErrors[itemKey(item)]}
              onDone={day.complete} onStart={day.start} onMove={day.move} onMoveInDialog={day.moveInDialog} onBlocked={() => undefined} onOpen={onOpen} />
          ))}
        </Box>
      )}
    </Box>
  );
}
