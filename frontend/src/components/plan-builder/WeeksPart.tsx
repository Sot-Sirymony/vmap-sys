import { Suspense } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { LoadWeek, PlanCapacity, PlanLoad } from '../../types/vision';
import { Button } from '../common/Button';
import { lazyPart } from '../common/lazyPart';
import { Loading } from '../common/Loading';
import { PartErrorBoundary } from '../common/PartErrorBoundary';
import { DateFlowViews, type DateFlow } from './DatePreview';
import { Disclosure } from './parts';
import { HOURS_FIELD, PlanHours } from './PlanHours';
import { fieldId } from './problems';
import { day } from './TaskChips';

const WeekChart = lazyPart(() => import('./WeekChart'));
/** Room for one week, so the "Too full" words of two weeks never touch. */
const WEEK_WIDTH = 52;

type Props = Readonly<{
  token: string;
  capacity: PlanCapacity | null;
  onCapacityChange: (capacity: PlanCapacity) => void;
  load: PlanLoad | null;
  error: string;
  flow: DateFlow;
  /** "It's fine as it is" was chosen. */
  kept: boolean;
  onKeep: (keep: boolean) => void;
  onAddHours: () => void;
  onAddDates: () => void;
}>;

/** V76 (FR-76-34 to FR-76-38): hours a week, the weeks against them, and ways to make the plan fit. */
export function WeeksPart({ token, capacity, onCapacityChange, load, error, flow, kept, onKeep, onAddHours, onAddDates }: Props) {
  const full = load?.weeks.filter((week) => week.full).length ?? 0;
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {capacity && <PlanHours token={token} capacity={capacity} onSaved={onCapacityChange} />}
      {error && <Alert severity="error">{error}</Alert>}
      {!load && !error && <Loading />}
      {load && <Weeks load={load} />}
      {load && load.noHours + load.noDate > 0 && (
        <Box sx={{ display: 'flex', columnGap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2">
            {load.noHours === 1 ? tr('1 item has no hours and {m} have no date, so they are not in the chart.', { m: load.noDate })
              : tr('{n} items have no hours and {m} have no date, so they are not in the chart.', { n: load.noHours, m: load.noDate })}
          </Typography>
          {load.noHours > 0 && <Button variant="text" onClick={onAddHours}>{tr('Add hours')}</Button>}
          {load.noDate > 0 && <Button variant="text" onClick={onAddDates}>{tr('Add dates')}</Button>}
        </Box>
      )}
      {full > 0 && (
        <Box component="section" aria-labelledby="pb-fit" id={fieldId(undefined, 'conflict')} tabIndex={-1} sx={{ display: 'grid', gap: 1 }}>
          <Typography id="pb-fit" variant="subtitle2" component="h4">{tr('Make it fit')}</Typography>
          <Typography variant="body2">
            {full === 1 ? tr('1 week has more work than your hours.') : tr('{count} weeks have more work than your hours.', { count: full })}
            {kept ? ` ${tr('You chose to keep it as it is.')}` : ''}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {kept ? <Button variant="secondary" onClick={() => onKeep(false)}>{tr('Show the choices again')}</Button> : (
              <>
                <Button variant="secondary" disabled={flow.busy !== null} onClick={() => void flow.ask('SPREAD')}>{tr('Spread the work')}</Button>
                <Button variant="secondary" disabled={flow.busy !== null} onClick={() => void flow.ask('MORE_TIME')}>{tr('Give me more time')}</Button>
                <Button variant="secondary" onClick={() => document.getElementById(HOURS_FIELD)?.focus()}>{tr('I have more hours')}</Button>
                <Button variant="text" onClick={() => onKeep(true)}>{tr("It's fine as it is")}</Button>
              </>
            )}
          </Box>
        </Box>
      )}
      <DateFlowViews flow={flow} />
    </Box>
  );
}

const hours = (value: number) => tr('{hours} h', { hours: Math.round(Number(value) * 10) / 10 });

function Weeks({ load }: Readonly<{ load: PlanLoad }>) {
  const { weeks, hoursPerWeek } = load;
  if (weeks.every((week) => !Number(week.saved) && !Number(week.draft))) {
    return <Typography variant="body2" color="text.secondary">{tr('Nothing with hours and a date in the next weeks yet.')}</Typography>;
  }
  return (
    <Box component="section" aria-label={tr('Hours in each week')} sx={{ minWidth: 0 }}>
      <Box sx={{ display: 'flex', columnGap: 2, rowGap: 0.5, flexWrap: 'wrap', mb: 0.5 }}>
        <Key label={tr('Already in your plan')} sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: 'var(--chart-other)' }} />
        <Key label={tr('New in this draft')} sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: 'var(--chart-1)' }} />
        {hoursPerWeek ? (
          <Key label={tr('Your hours: {hours} h a week', { hours: Number(hoursPerWeek) })}
            sx={{ width: 16, borderTop: '2px dashed', borderColor: 'text.secondary' }} />
        ) : <Typography variant="caption" color="text.secondary">{tr('Say your hours a week to see which weeks are too full.')}</Typography>}
      </Box>
      <Box role="group" tabIndex={0} aria-label={tr('Chart of the hours in each week. The same numbers are in the table below it.')} sx={{ overflowX: 'auto' }}>
        <Box sx={{ height: 220, minWidth: weeks.length * WEEK_WIDTH + 44, maxWidth: weeks.length * WEEK_WIDTH * 2 + 44 }}>
          <PartErrorBoundary><Suspense fallback={<Loading />}><WeekChart weeks={weeks} hoursPerWeek={hoursPerWeek} /></Suspense></PartErrorBoundary>
        </Box>
      </Box>
      {Number(load.later) > 0 && (
        <Typography variant="body2" color="text.secondary">{tr('After these weeks: {hours} h more.', { hours: Math.round(Number(load.later) * 10) / 10 })}</Typography>
      )}
      <Disclosure label={tr('Show as a table')}><WeekTable weeks={weeks} /></Disclosure>
    </Box>
  );
}

function Key({ label, sx }: Readonly<{ label: string; sx: object }>) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box aria-hidden="true" sx={sx} />
      <Typography variant="caption" color="text.secondary">{label}</Typography>
    </Box>
  );
}

function WeekTable({ weeks }: Readonly<{ weeks: LoadWeek[] }>) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small" aria-label={tr('Hours in each week')} sx={{ '& td, & th': { px: 1 }, fontVariantNumeric: 'tabular-nums' }}>
        <TableHead>
          <TableRow>
            <TableCell>{tr('Week of')}</TableCell>
            <TableCell align="right">{tr('In your plan')}</TableCell>
            <TableCell align="right">{tr('New')}</TableCell>
            <TableCell align="right">{tr('Total')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {weeks.map((week) => (
            <TableRow key={week.weekStart}>
              <TableCell component="th" scope="row">{day(week.weekStart)}{week.full ? ` · ${tr('Too full')}` : ''}</TableCell>
              <TableCell align="right">{hours(week.saved)}</TableCell>
              <TableCell align="right">{hours(week.draft)}</TableCell>
              <TableCell align="right">{hours(Number(week.saved) + Number(week.draft))}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
