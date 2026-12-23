import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { getReminderSettings } from '../../api/accountApi';
import { getReviewRhythm } from '../../api/reviewApi';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { PlanDraftContent, ReviewRhythmChoice, Weekday } from '../../types/vision';
import { Button } from '../common/Button';
import { type DraftUpdate, LAST_DAY, defaultRhythm, nextReviews, planMonths } from './draftModel';
import { WEEKDAYS } from './PlanHours';

const ON_TODAY = 'On Today and Reviews; in your reminder email if reminders are on.';
const ON_REVIEWS = 'On Reviews; in your reminder email if reminders are on.';

type Props = Readonly<{
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  dreamId: number;
  dreamDate?: string | null;
  token: string;
  today: Date;
}>;

/**
 * V31 v1 step 3 (DC-FR-48, DC-FR-49), V76 (FR-76-39, FR-76-40): when to look
 * back. The rhythm starts from the dream's saved one, or from the suggestion
 * for the plan's length; it is kept in the draft and saved with the plan.
 * Reminder emails are only shown here, never turned on (D-31-9).
 */
export function ScheduleStage({ content, onChange, dreamId, dreamDate, token, today }: Props) {
  const rhythm = content.reviewRhythm;
  const [loaded, setLoaded] = useState(rhythm != null);
  const [reminders, setReminders] = useState<boolean | null>(null);
  const suggested = defaultRhythm(content, dreamDate, today);

  useEffect(() => {
    let cancelled = false;
    getReminderSettings(token).then((settings) => !cancelled && setReminders(settings.enabled)).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (loaded) {
      return undefined;
    }
    let cancelled = false;
    const start = (saved: ReviewRhythmChoice | null) => {
      if (!cancelled) {
        onChange((draft) => (draft.reviewRhythm ? draft : { ...draft, reviewRhythm: saved ?? defaultRhythm(draft, dreamDate, today) }));
        setLoaded(true);
      }
    };
    getReviewRhythm(token, dreamId)
      .then((saved) => start(saved
        ? { daily: saved.daily, weeklyDay: saved.weeklyDay ?? null, monthlyDay: saved.monthlyDay ?? null, quarterly: saved.quarterly } : null))
      .catch(() => start(null));
    return () => {
      cancelled = true;
    };
    // The rhythm is filled in once, when the stage first opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, token, dreamId]);

  if (!rhythm) {
    return null;
  }
  const set = (patch: Partial<ReviewRhythmChoice>) => onChange((draft) => ({ ...draft, reviewRhythm: { ...(draft.reviewRhythm ?? suggested), ...patch } }));
  const next = nextReviews(rhythm, today);
  const none = !rhythm.daily && !rhythm.weeklyDay && !rhythm.monthlyDay && !rhythm.quarterly;
  const isSuggested = rhythm.daily === suggested.daily && (rhythm.weeklyDay ?? null) === (suggested.weeklyDay ?? null)
    && (rhythm.monthlyDay ?? null) === (suggested.monthlyDay ?? null) && rhythm.quarterly === suggested.quarterly;
  const months = Math.max(1, Math.round(planMonths(content, dreamDate, today)));
  const use = <Button variant="secondary" onClick={() => set(suggested)}>{tr('Use the suggested rhythm')}</Button>;

  return (
    <Box component="section" aria-labelledby="pb-rhythm" sx={{ display: 'grid', gap: 1 }}>
      <Typography id="pb-rhythm" variant="subtitle2" component="h4">{tr('When you will look back')}</Typography>
      {!none && (
        <Box sx={{ display: 'flex', columnGap: 1, rowGap: 0.5, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2" color="text.secondary">
            {isSuggested ? tr('Suggested for a {n}-month plan.', { n: months }) : tr('You chose your own rhythm.')}
          </Typography>
          {!isSuggested && use}
        </Box>
      )}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        <ReviewRow what={tr('Close the day on Today, about 2 minutes.')} where={ON_TODAY} next={next.daily}>
          <FormControlLabel control={<Checkbox checked={rhythm.daily} onChange={(event) => set({ daily: event.target.checked })} />}
            label={tr('Daily check-in')} />
        </ReviewRow>
        <ReviewRow where={ON_TODAY} next={next.weekly}>
          <TextField select size="small" fullWidth label={tr('Weekly review')} value={rhythm.weeklyDay ?? ''}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
            onChange={(event) => set({ weeklyDay: (event.target.value || null) as Weekday | null })}>
            <MenuItem value="">{tr('No weekly review')}</MenuItem>
            {WEEKDAYS.map((item) => <MenuItem key={item.id} value={item.id}>{tr(item.label)}</MenuItem>)}
          </TextField>
        </ReviewRow>
        <ReviewRow where={ON_REVIEWS} next={next.monthly}>
          <TextField select size="small" fullWidth label={tr('Monthly review')} value={rhythm.monthlyDay ?? ''}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
            onChange={(event) => set({ monthlyDay: Number(event.target.value) || null })}>
            <MenuItem value="">{tr('No monthly review')}</MenuItem>
            {Array.from({ length: 28 }, (_, index) => index + 1).map((value) => <MenuItem key={value} value={value}>{tr('Day {day}', { day: value })}</MenuItem>)}
            <MenuItem value={LAST_DAY}>{tr('Last day')}</MenuItem>
          </TextField>
        </ReviewRow>
        <ReviewRow where={ON_REVIEWS} next={next.quarterly}>
          <FormControlLabel control={<Checkbox checked={rhythm.quarterly} onChange={(event) => set({ quarterly: event.target.checked })} />}
            label={tr('Quarterly review')} />
        </ReviewRow>
      </Box>
      {none && (
        <Alert severity="info" action={use}>{tr('No reviews chosen. Looking back once a week helps most plans stay on track.')}</Alert>
      )}
      {reminders !== null && (
        <Typography variant="body2">
          {reminders ? tr('Reminder emails: on') : (
            <>
              {tr('Reminder emails: off')}{' · '}
              <Link href="/settings/account" target="_blank" rel="noopener" aria-label={`${tr('Turn on in Settings')} ${tr('(opens in a new tab)')}`}>
                {tr('Turn on in Settings')}
              </Link>
            </>
          )}
        </Typography>
      )}
    </Box>
  );
}

/** One kind of review: its choice, what it is, where it shows and when it is next. */
function ReviewRow({ what, where, next, children }: Readonly<{ what?: string; where: string; next?: Date; children: React.ReactNode }>) {
  return (
    <Box component="li" sx={{ display: 'grid', columnGap: 2, rowGap: 0.5, alignItems: 'center', py: 1, borderTop: 1, borderColor: 'divider',
      gridTemplateColumns: { xs: '1fr', sm: '240px minmax(0, 1fr)' } }}>
      <Box>{children}</Box>
      <Box>
        {what && <Typography variant="body2">{what}</Typography>}
        <Typography variant="caption" color="text.secondary" component="div">{tr(where)}</Typography>
        {next && <Typography variant="body2">{tr('Next: {date}', { date: formatDate(next, { weekday: true, year: true }) })}</Typography>}
      </Box>
    </Box>
  );
}
