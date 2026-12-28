import { useEffect, useState } from 'react';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { getPlanBatchMetrics } from '../../../../api/planBatchApi';
import { tr } from '../../../../i18n/translate';
import type { PlanBatchFailure, PlanBatchMetrics, PlanBatchWeek } from '../../../../types/planBatch';
import { formatDay } from '../../../../utils/formatDay';
import { ReportCard, TableFrame } from '../../ReportCard';

/** FR-90-20: each kind of failure in plain words. */
export const FAILURE_WORDS: Record<PlanBatchFailure, string> = {
  TEMPORARY: 'Temporary problem',
  FIX_INPUT: 'Wrong value',
  NOT_ALLOWED: 'Not allowed',
  NOT_FOUND: 'Item not found',
  CHANGED: 'Changed meanwhile',
};

/** V90 (FR-90-35): batches by week for the program admin. Numbers only: no names, titles or text. */
export function BatchMetricsCard({ token }: { token: string }) {
  const [metrics, setMetrics] = useState<PlanBatchMetrics | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getPlanBatchMetrics(token).then(setMetrics)
      .catch((loadError) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load this.')));
  }, [token]);

  return (
    <ReportCard
      title={tr('Batches of changes')}
      subheader={tr('Counts only. A week with fewer than {count} people is not shown.', { count: metrics?.minimumPeople ?? 10 })}
      error={error}
      loading={!metrics}
      empty={metrics && metrics.weeks.length === 0 ? tr('No batches yet.') : null}
    >
        {metrics && metrics.weeks.length > 0 && (
          <TableFrame label={tr('Batches of changes')}>
            <Table size="small" aria-label={tr('Batches of changes')}>
              <TableHead>
                <TableRow>
                  <TableCell>{tr('Week from')}</TableCell>
                  <TableCell align="right">{tr('Batches')}</TableCell>
                  <TableCell align="right">{tr('Changes')}</TableCell>
                  <TableCell align="right">{tr('Saved')}</TableCell>
                  <TableCell align="right">{tr('Typical time')}</TableCell>
                  <TableCell>{tr('Not saved, by reason')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>{metrics.weeks.map((week) => <Week key={week.weekStart} week={week} />)}</TableBody>
            </Table>
          </TableFrame>
        )}
    </ReportCard>
  );
}

function Week({ week }: { week: PlanBatchWeek }) {
  const day = <TableCell component="th" scope="row">{formatDay(week.weekStart)}</TableCell>;
  if (week.withheld) {
    return <TableRow>{day}<TableCell colSpan={5}>{tr('Too few users')}</TableCell></TableRow>;
  }
  const failures = Object.entries(week.failures).map(([kind, count]) => `${tr(FAILURE_WORDS[kind as PlanBatchFailure] ?? kind)}: ${count}`);
  return (
    <TableRow>
      {day}
      <TableCell align="right">{week.batches ?? '–'}</TableCell>
      <TableCell align="right">{week.items ?? '–'}</TableCell>
      <TableCell align="right">{week.successRate === null ? '–' : `${Math.round(week.successRate * 100)}%`}</TableCell>
      <TableCell align="right">{week.medianSeconds === null ? '–' : tr('{seconds} s', { seconds: Math.round(week.medianSeconds) })}</TableCell>
      <TableCell>{failures.join(', ') || '–'}</TableCell>
    </TableRow>
  );
}
