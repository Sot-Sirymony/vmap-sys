import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { Dream, PlanCapacity, PlanDraftContent, TaskItem, VisionStep } from '../../types/vision';
import { type MoveDreamDate, useDateProposal } from './DatePreview';
import { DatesStage } from './DatesStage';
import { type DraftUpdate, dateRows } from './draftModel';
import { ScheduleStage } from './ScheduleStage';
import { usePlanLoad } from './usePlanLoad';
import { WeeksPart } from './WeeksPart';
import { personNow } from '../../utils/localDate';
import { scrollToPart } from '../../utils/scroll';

type Props = Readonly<{
  dream: Dream;
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  existingSteps: VisionStep[];
  existingTasks: TaskItem[];
  token: string;
  saveDraft: () => Promise<void>;
  onMoveDreamDate: MoveDreamDate;
  onEditDream: () => void;
  onAddHours: () => void;
  capacity: PlanCapacity | null;
  onCapacityChange: (capacity: PlanCapacity) => void;
  today?: Date;
}>;

const isoDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * V53 (FR-53-14), V76 (FR-76-29): When in two parts. First a date for every
 * item with what is wrong and a fix; then the weeks against the user's hours
 * and the days to look back. Nothing moves without the user's say.
 */
export function WhenStage({ dream, content, onChange, existingSteps, existingTasks, token, saveDraft, onMoveDreamDate, onEditDream, onAddHours,
  capacity, onCapacityChange, today = personNow() }: Props) {
  const [only, setOnly] = useState<Set<string> | null>(null);
  const proposal = { onChange, token, dreamId: dream.id, dreamDate: dream.targetDate, onMoveDreamDate, saveDraft };
  const dates = useDateProposal(proposal);
  const weeks = useDateProposal(proposal);
  const { load, error } = usePlanLoad({ token, dreamId: dream.id, saveDraft,
    version: JSON.stringify([content.goals, dream.targetDate, capacity?.hoursPerWeek, capacity?.workDays]) });
  const iso = isoDay(today);
  const rows = dateRows(content, dream, existingSteps, existingTasks, iso);

  function show(on: boolean) {
    setOnly(on ? new Set(rows.filter((row) => row.trouble).map((row) => row.key)) : null);
  }

  return (
    <Stack spacing={3}>
      <Typography variant="body2">{tr("Give every item a date, check the plan fits your weeks, then choose when you'll look back.")}</Typography>
      <DatesStage dream={dream} rows={rows} onChange={onChange} flow={dates} today={iso} onEditDream={onEditDream} only={only} onOnly={show} />
      <Box component="section" aria-labelledby="pb-when-weeks" sx={{ display: 'grid', gap: 2 }}>
        <Typography id="pb-when-weeks" variant="subtitle1" component="h3">{tr('Your weeks and reviews')}</Typography>
        <WeeksPart token={token} capacity={capacity} onCapacityChange={onCapacityChange} load={load} error={error} flow={weeks}
          kept={!!content.keepFullWeeks} onKeep={(keepFullWeeks) => onChange((draft) => ({ ...draft, keepFullWeeks }))} onAddHours={onAddHours}
          onAddDates={() => {
            show(true);
            scrollToPart(document.getElementById('pb-when-dates'));
          }} />
        <ScheduleStage content={content} onChange={onChange} dreamId={dream.id} dreamDate={dream.targetDate} token={token} today={today} />
      </Box>
    </Stack>
  );
}
