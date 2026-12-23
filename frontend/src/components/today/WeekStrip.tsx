import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DailyPlanWeekDay } from '../../types/vision';
import { dayText } from './todayModel';
import { ICON_SIZE } from '../../design/sizes';

/**
 * V55 (FR-55-11): This week, Monday to Sunday (Q-55-4), with the items done
 * each day and a mark when the day was closed. A past day or today opens its
 * done list. No streak and no red for empty days: a calm record, not a score.
 */
export function WeekStrip({ week, today }: Readonly<{ week: DailyPlanWeekDay[]; today: string }>) {
  const [shown, setShown] = useState<string | null>(null);
  if (week.length === 0) return null;
  const done = week.reduce((sum, day) => sum + day.done, 0);
  const closed = week.filter((day) => day.closed).length;
  const open = week.find((day) => day.date === shown);

  return (
    <Card component="section" aria-labelledby="this-week-heading" data-testid="week-strip">
      <CardContent>
        <Typography id="this-week-heading" variant="subtitle2" component="h2">
          {tr('This week: {done} done · {closed} days closed', { done, closed })}
        </Typography>
        <Box component="ul" sx={{ m: 0, p: 0, mt: 1, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 0.5 }}>
          {week.map((day) => {
            const past = day.date <= today;
            const label = tr('{day}: {count} done{closed}', {
              day: dayText(day.date, true),
              count: day.done,
              closed: day.closed ? tr(', day closed') : '',
            });
            return (
              <Box component="li" key={day.date}>
                <Box component="button" type="button" disabled={!past} aria-pressed={shown === day.date}
                  onClick={() => setShown(shown === day.date ? null : day.date)}
                  sx={{
                    all: 'unset', boxSizing: 'border-box', width: '100%', minHeight: 56, cursor: past ? 'pointer' : 'default', position: 'relative',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.25,
                    borderRadius: 'var(--style-radius-control)', border: 1,
                    borderColor: day.date === today ? 'primary.main' : 'divider',
                    bgcolor: shown === day.date ? 'action.selected' : 'transparent',
                    color: past ? 'text.primary' : 'text.secondary',
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                  }}>
                  <span className="sr-only">{label}</span>
                  <Typography variant="caption" component="span" aria-hidden>{dayText(day.date, 'short').split(/[ ,]/)[0]}</Typography>
                  <Typography variant="body2" component="span" sx={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 0.25 }} aria-hidden>
                    {past ? day.done : '–'}
                    {day.closed && <CheckCircle2 size={ICON_SIZE.inline} />}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
        {open && (
          <Box sx={{ mt: 1 }} aria-live="polite">
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{dayText(open.date, true)}</Typography>
            {open.items.length === 0 ? (
              <Typography variant="body2" color="text.secondary">{tr('Nothing marked done that day.')}</Typography>
            ) : (
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {open.items.map((item) => <li key={`${item.kind}-${item.id}`}><Typography variant="body2">{item.title}</Typography></li>)}
              </Box>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
