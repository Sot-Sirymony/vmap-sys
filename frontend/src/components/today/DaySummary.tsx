import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import { summaryOf } from './todayModel';
import { scrollToPart } from '../../utils/scroll';

const scrollTo = (id: string) => () => scrollToPart(document.getElementById(id));

/**
 * V55 (FR-55-04, FR-55-05) adds "· {n} stuck" and "· {n} waiting".
 * V52 (FR-52-01, FR-52-21): "{n} to do · {n} late · {n} done" with a thin bar
 * for today's items. Each count scrolls to its group. Sticks to the top while
 * the day scrolls, and is announced when it changes.
 */
export function DaySummary({ toDo, late, done, stuck = 0, waiting = 0 }: Readonly<{
  toDo: number; late: number; done: number; stuck?: number; waiting?: number;
}>) {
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
        {/* FR-55-04, FR-55-05: Stuck and Waiting have their own counts, outside to do (BR-55-05). */}
        {stuck > 0 && <><span aria-hidden="true">·</span>{count(stuck, '{count} stuck', 'today-stuck')}</>}
        {waiting > 0 && <><span aria-hidden="true">·</span>{count(waiting, '{count} waiting', 'today-waiting')}</>}
      </Typography>
      {total > 0 && (
        <LinearProgress variant="determinate" value={percent} sx={{ mt: 0.75, height: 4, borderRadius: '2px' }}
          aria-label={tr('{percent}% of today done', { percent })} />
      )}
    </Box>
  );
}
