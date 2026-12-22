import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { getStreamlineReport } from '../../api/streamlineApi';
import { tabular } from '../dashboard/surface';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { StreamlineReport, StreamlineReportRow } from '../../types/streamline';
import { hours, ORIGIN_LABELS, STAGE_NAMES } from './streamlineLabels';

const HIDDEN = '—';

function count(value: number | null): string {
  return value === null ? HIDDEN : String(value);
}

/**
 * V45 (FR-45-05): the product owner's Streamline report, for holders of "View
 * Streamline report". Counts only: no plan text, codes or people (D-23-3). Any
 * group of fewer than 5 users is hidden; the totals always show.
 */
export function StreamlineReportCard({ token }: { token: string }) {
  const [days, setDays] = useState(90);
  const [report, setReport] = useState<StreamlineReport | null>(null);
  const [error, setError] = useState('');
  const origins = ORIGIN_LABELS();
  const stages = STAGE_NAMES();

  useEffect(() => {
    setError('');
    getStreamlineReport(token, days).then(setReport)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Could not load the report.')));
  }, [token, days]);

  const rows = (title: string, label: (row: StreamlineReportRow) => string, list: StreamlineReportRow[], completed: boolean) => (
    <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', ...tabular, '& th, & td': { textAlign: 'left', py: 0.5, pr: 1 } }}>
      <caption style={{ textAlign: 'left', fontWeight: 600 }}>{title}</caption>
      <thead>
        <tr>
          <th scope="col">{completed ? tr('Started from') : tr('Stage')}</th>
          <th scope="col">{tr('Users')}</th>
          <th scope="col">{completed ? tr('Reviews started') : tr('Reviews that reached it')}</th>
          {completed && <th scope="col">{tr('Completed')}</th>}
        </tr>
      </thead>
      <tbody>
        {list.map((row) => (
          <tr key={row.key}>
            <th scope="row" style={{ fontWeight: 400 }}>{label(row)}</th>
            <td>{row.hidden ? tr('Fewer than 5 users') : count(row.users)}</td>
            <td>{count(row.count)}</td>
            {completed && <td>{count(row.completed)}</td>}
          </tr>
        ))}
      </tbody>
    </Box>
  );

  return (
    <Box component="section" aria-label={tr('Streamline report')} sx={{ ...surface('card'), display: 'grid', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h2">{tr('Streamline report')}</Typography>
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
            {tr('Counts across all users. No plan text or names. Groups of fewer than 5 users are hidden.')}
          </Typography>
        </Box>
        <TextField select size="small" label={tr('Period')} value={days} sx={{ minWidth: 150 }} onChange={(event) => setDays(Number(event.target.value))}>
          {[30, 90, 365].map((value) => <MenuItem key={value} value={value}>{tr('Last {days} days', { days: value })}</MenuItem>)}
        </TextField>
      </Box>
      {error && <Alert severity="warning">{error}</Alert>}
      {report && (
        <>
          <Typography variant="body2">
            {tr('{started} reviews started by {users} users: {completed} completed, {abandoned} stopped.',
              { started: report.started, users: report.users, completed: report.completed, abandoned: report.abandoned })}
            {' '}
            {/* V46 (FR-46-20): wrong clicks are not starts. */}
            {tr('{cancelled} cancelled before anything changed (not counted as started).', { cancelled: report.cancelled ?? 0 })}
          </Typography>
          {rows(tr('Where reviews were started'), (row) => origins[row.key] ?? row.key, report.origins, true)}
          {rows(tr('How far reviews got'), (row) => tr('Stage {number}: {name}', { number: row.key, name: stages[Number(row.key) - 1] }), report.stages, false)}
          <Box sx={{ ...surface('inset'), p: 1.25, display: 'grid', gap: 0.5 }}>
            <Typography variant="subtitle2" component="h3">{tr('Results after 90 days')}</Typography>
            {report.resultsHidden ? (
              <Typography variant="body2">{tr('Fewer than 5 users have a 90-day result in this period.')}</Typography>
            ) : (
              <Typography variant="body2">
                {tr('{reviews} reviews: {net} items removed, {hours} estimated hours removed; {faster} faster, {slower} slower, {noData} not enough data.', {
                  reviews: count(report.reviewsWithResult), net: count(report.netRemoved), hours: hours(report.hoursRemoved),
                  faster: count(report.faster), slower: count(report.slower), noData: count(report.noData),
                })}
              </Typography>
            )}
          </Box>
          {/* V46 (FR-46-20, KPI-02, KPI-04): is the review getting easier? Hidden like the method counts. */}
          <Box sx={{ ...surface('inset'), p: 1.25, display: 'grid', gap: 0.5 }} data-testid="report-ux">
            <Typography variant="subtitle2" component="h3">{tr('How easy reviews are')}</Typography>
            {report.medianDaysToFinish === null || report.medianDaysToFinish === undefined ? (
              <Typography variant="body2">{tr('Fewer than 5 users completed a review in this period.')}</Typography>
            ) : (
              <Typography variant="body2">
                {tr('Usual time from start to finish: {days}. "Done, next stage" refused {refused} times per completed review.', {
                  days: tr('{days} days', { days: Number(report.medianDaysToFinish).toFixed(1) }),
                  refused: Number(report.refusedPerCompleted ?? 0).toFixed(1),
                })}
              </Typography>
            )}
          </Box>
          {/* V82 (FR-82-26): Boil it down, hidden below 5 users like the other breakdowns. */}
          <Box sx={{ ...surface('inset'), p: 1.25, display: 'grid', gap: 0.5 }} data-testid="report-ground">
            <Typography variant="subtitle2" component="h3">{tr('Boil it down')}</Typography>
            {report.groundHidden !== false ? (
              <Typography variant="body2">{tr('Fewer than 5 users used Boil it down in this period.')}</Typography>
            ) : (
              <Typography variant="body2">
                {tr('{reviews} reviews used Boil it down. {inherited} beliefs were marked inherited. {created} new answers were tested, {finished} of them finished.', {
                  reviews: count(report.reviewsWithGround ?? null), inherited: count(report.beliefsInherited ?? null),
                  created: count(report.testsCreated ?? null), finished: count(report.testsFinished ?? null),
                })}
              </Typography>
            )}
          </Box>
          <Box sx={{ ...surface('inset'), p: 1.25, display: 'grid', gap: 0.5 }}>
            <Typography variant="subtitle2" component="h3">{tr('Following the method')}</Typography>
            {report.methodHidden ? (
              <Typography variant="body2">{tr('Fewer than 5 users answered stage 1 or completed a review in this period.')}</Typography>
            ) : (
              <Typography variant="body2">
                {tr('{named} of {questioned} questioned items have a named owner. {hint} completed reviews brought back fewer than 1 in 10 cut items.', {
                  named: count(report.itemsNamed), questioned: count(report.itemsQuestioned), hint: count(report.reviewsWithHint),
                })}
              </Typography>
            )}
          </Box>
        </>
      )}
    </Box>
  );
}
