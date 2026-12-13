import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { PlanCapacity, PlanDraftContent } from '../../types/vision';
import { Button } from '../common/Button';
import { DatesStage } from './DatesStage';
import { type DraftUpdate, suggestDates, undatedItems, updateStep, updateTask } from './draftModel';
import { DateField } from './parts';
import { fieldId } from './problems';
import { ScheduleStage } from './ScheduleStage';
import type { RuleCheck } from './useRuleCheck';

type Props = {
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  dreamId: number;
  dreamDate?: string | null;
  token: string;
  check: RuleCheck;
  onMoveDreamDate: (date: string) => Promise<void>;
  capacity: PlanCapacity | null;
  onCapacityChange: (capacity: PlanCapacity) => void;
  today?: Date;
};

const isoDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * V53 (FR-53-14, BR-53-05): When joins the old Dates and Schedule stages.
 * First the dates: what still has none, Suggest dates, and the date
 * conflicts with their fixes. Then the week load with Spread the dates, and
 * the review rhythm. A missing date is a problem only from here on (FR-53-06).
 */
export function WhenStage({ content, onChange, dreamId, dreamDate, token, check, onMoveDreamDate, capacity, onCapacityChange,
  today = new Date() }: Props) {
  const undated = undatedItems(content);
  const [notice, setNotice] = useState('');

  function fill() {
    const result = suggestDates(content, dreamDate, isoDay(today));
    onChange(result.content);
    setNotice(tr('Filled {count} date(s). Check them, and change any that do not fit.', { count: result.filled }));
  }

  return (
    <Stack spacing={3}>
      <Box component="section" aria-labelledby="pb-when-dates" sx={{ display: 'grid', gap: 1.5 }}>
        <Typography id="pb-when-dates" variant="subtitle1" component="h3">{tr('Dates')}</Typography>
        {undated.length > 0 ? (
          <Box sx={{ display: 'grid', gap: 1 }}>
            <Typography variant="body2">{tr('Without a date ({count})', { count: undated.length })}</Typography>
            <Box>
              <Button variant="secondary" onClick={fill}>{tr('Suggest dates')}</Button>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                {tr('Spreads the missing dates from today to each goal\'s date. Nothing is saved until you add the plan.')}
              </Typography>
            </Box>
            {undated.map((item) => (
              <Box key={item.key} sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: '1fr 220px' }, alignItems: 'center' }}>
                <Typography variant="body2">
                  {item.kind === 'STEP' ? tr('Step') : tr('Task')}: {item.title || tr('Untitled')}
                </Typography>
                <DateField label={item.kind === 'STEP' ? 'Target date' : 'Due date'} id={fieldId(item.key, 'date')} value={null}
                  onChange={(value) => onChange((current) => (item.kind === 'STEP'
                    ? updateStep(current, item.goalKey, item.key, { targetDate: value })
                    : updateTask(current, item.goalKey, item.stepKey, item.key, { dueDate: value })))} />
              </Box>
            ))}
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">{tr('Every new step and task has a date.')}</Typography>
        )}
        {notice && <Alert severity="info" onClose={() => setNotice('')}>{notice}</Alert>}
        <DatesStage onChange={onChange} check={check} onMoveDreamDate={onMoveDreamDate} />
      </Box>
      <ScheduleStage content={content} onChange={onChange} dreamId={dreamId} dreamDate={dreamDate} token={token}
        capacity={capacity} onCapacityChange={onCapacityChange} today={today} />
    </Stack>
  );
}
