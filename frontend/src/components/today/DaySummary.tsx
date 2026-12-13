import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import { summaryOf } from './todayModel';

const scrollTo = (id: string) => () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/**
 * V52 (FR-52-01, FR-52-21): "{n} to do · {n} late · {n} done" with a thin bar
 * for today's items. Each count scrolls to its group. Sticks to the top while
 * the day scrolls, and is announced when it changes.
 */
export function DaySummary({ toDo, late, done }: Readonly<{ toDo: number; late: number; done: number }>) {
  const { percent, total } = summaryOf(late, toDo, done);
  const count = (value: number, text: string, target: string) => (
    <Box component="button" type="button" onClick={scrollTo(target)} disabled={value === 0}
      sx={{ all: 'unset', cursor: value ? 'pointer' : 'default', fontWeight: 600, '&:hover': { textDecoration: value ? 'underline' : 'none' },
        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 } }}>
      {tr(text, { count: value })}
    </Box>
  );
  return (
    <Box data-testid="day-summary" className="today-summary"
      sx={{ position: 'sticky', top: 0, zIndex: 2, bgcolor: 'background.default', py: 1 }}>
      <Typography variant="body2" component="p" aria-live="polite" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', m: 0 }}>
        {count(toDo, '{count} to do', 'today-due')}
        <span aria-hidden="true">·</span>
        {count(late, '{count} late', 'today-late')}
        <span aria-hidden="true">·</span>
        {count(done, '{count} done', 'today-done')}
      </Typography>
      {total > 0 && (
        <LinearProgress variant="determinate" value={percent} sx={{ mt: 0.75, height: 4, borderRadius: '2px' }}
          aria-label={tr('{percent}% of today done', { percent })} />
      )}
    </Box>
  );
}
