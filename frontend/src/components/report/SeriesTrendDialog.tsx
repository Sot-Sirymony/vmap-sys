import { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Link } from 'react-router';
import { getReportSeriesTrend } from '../../api/savedReportApi';
import { formatMonth } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import { chartPrimary } from '../../theme';
import type { ReportSeries, ReportTrend, ReportTrendPoint } from '../../types/vision';
import { reportDate } from '../../utils/managementReport';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { ChartTooltipContent } from '../dashboard/ChartTooltipContent';
import { ReportChartCard } from './ReportCharts';

/** A point's period, short: the month for a monthly series, else the period's last day. */
export function trendLabel(point: ReportTrendPoint, cadence: ReportSeries['cadence']) {
  const end = point.periodTo ?? point.finalizedAt?.slice(0, 10);
  if (!end) return point.code;
  return cadence === 'MONTHLY' && point.periodFrom ? formatMonth(new Date(`${point.periodFrom}T00:00:00`)) : reportDate(end);
}

/** V51 FR-51-04: one sentence on how the series moved, so no figure depends on reading the chart. */
export function trendSummary(points: ReportTrendPoint[], label: (point: ReportTrendPoint) => string) {
  if (points.length === 0) return tr('No final reports in this series yet. Finalise one to start its trend.');
  if (points.length === 1) {
    return tr('One final report so far: {progress}% overall progress in {period}.', {
      progress: Math.round(points[0].overallProgress), period: label(points[0]),
    });
  }
  const first = points[0];
  const last = points[points.length - 1];
  return tr('Overall progress went from {from}% in {start} to {to}% in {end}. Off track goals: {offFrom} then {offTo}.', {
    from: Math.round(first.overallProgress), start: label(first), to: Math.round(last.overallProgress), end: label(last),
    offFrom: first.offTrack, offTo: last.offTrack,
  });
}

/**
 * V51 FR-51-04, AC-51-02, NFR-51-02: a series' trend across its final
 * reports: overall progress as a line, with a text summary and View as
 * table, and a table of the four figures (progress, health split, overdue,
 * blocked) by period. From each report's frozen figures only.
 */
export function SeriesTrendDialog({ token, series, title, onClose }: Readonly<{
  token: string;
  series: ReportSeries;
  title: string;
  onClose: () => void;
}>) {
  const phone = useMediaQuery('(max-width:599.95px)');
  const [trend, setTrend] = useState<ReportTrend | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getReportSeriesTrend(token, series.seriesId)
      .then((next) => active && setTrend(next))
      .catch((loadError) => active && setError(loadError instanceof Error ? loadError.message : tr('Unable to load the trend.')));
    return () => {
      active = false;
    };
  }, [token, series.seriesId]);

  const label = (point: ReportTrendPoint) => trendLabel(point, series.cadence);
  const points = trend?.points ?? [];
  const data = points.map((point) => ({ name: label(point), progress: Math.round(point.overallProgress) }));

  return (
    <Dialog open onClose={onClose} aria-labelledby="series-trend-title" fullScreen={phone} maxWidth="md" fullWidth>
      <DialogTitle id="series-trend-title">{tr('Trend: {series}', { series: title })}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        {error && <ErrorMessage message={error} />}
        {!trend && !error && <Loading />}
        {trend && (
          <>
            <ReportChartCard title={tr('Overall progress by report')} summary={trendSummary(points, label)}
              headers={[tr('Period'), tr('Overall progress')]}
              rows={points.map((point) => ({ label: label(point), values: [`${Math.round(point.overallProgress)}%`] }))}>
              {points.length > 0 && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ left: 8, right: 16 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                    <YAxis type="number" domain={[0, 100]} tickFormatter={(value: number) => `${value}%`} tickLine={false} axisLine={false} width={40} />
                    <RechartsTooltip content={<ChartTooltipContent />} />
                    <Line dataKey="progress" name={tr('Overall progress %')} type="monotone" stroke={chartPrimary} strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </ReportChartCard>
            {points.length > 0 && (
              <Box sx={{ overflowX: 'auto' }}>
                <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', '& th, & td': { textAlign: 'left', py: 0.75, pr: 2, borderBottom: '1px solid var(--divider)' } }}>
                  <caption style={{ textAlign: 'left', paddingBottom: 8 }}>{tr('Figures of each final report, as fixed when it was finalised.')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{tr('Period')}</th>
                      <th scope="col">{tr('Report')}</th>
                      <th scope="col">{tr('Overall progress')}</th>
                      <th scope="col">{tr('On track')}</th>
                      <th scope="col">{tr('At risk')}</th>
                      <th scope="col">{tr('Off track')}</th>
                      <th scope="col">{tr('Overdue tasks')}</th>
                      <th scope="col">{tr('Blocked tasks')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {points.map((point) => (
                      <tr key={point.reportId}>
                        <th scope="row">{label(point)}</th>
                        <td>
                          <Link to={`/vision-map/reports/${point.reportId}`}>{point.name}</Link>
                          {!point.verified && (
                            <Typography variant="caption" color="warning.main" component="span">{` · ${tr('figures not confirmed')}`}</Typography>
                          )}
                        </td>
                        <td>{`${Math.round(point.overallProgress)}%`}</td>
                        <td>{point.onTrack}</td>
                        <td>{point.atRisk}</td>
                        <td>{point.offTrack}</td>
                        <td>{point.overdueTasks}</td>
                        <td>{point.blockedTasks}</td>
                      </tr>
                    ))}
                  </tbody>
                </Box>
              </Box>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="secondary" onClick={onClose}>{tr('Close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
