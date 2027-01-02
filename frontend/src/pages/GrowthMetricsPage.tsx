import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ApiError } from '../api/apiClient';
import { getGrowthMetrics } from '../api/growthApi';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../i18n/formatDate';
import { adminDateTime } from '../utils/adminDate';
import { tr } from '../i18n/translate';
import type { GrowthMetric, GrowthMetricsReport, ReminderWeek } from '../types/growth';
import { PageSection } from './PageSection';

/** What each figure means, in one line (GW-FR-14). */
const LABELS: Record<string, { name: string; help: string }> = {
  habit: { name: 'Habit', help: 'Active users with 5 or more complete days in a week' },
  rightThings: { name: 'Right things', help: 'Average Task diligence %' },
  reflection: { name: 'Reflection', help: 'Active users with 3 or more Weekly Reviews in the month' },
  routineTime: { name: 'Routine time', help: 'Median minutes per complete day' },
  retention: { name: 'Retention', help: 'Users who signed up 90 to 120 days before the month ends and are still active' },
  activeUsers: { name: 'Active users', help: 'Signed in, or saved a Daily Log day, in the month' },
  // V68 GM-FR-11: Mentoring.
  quickStart: { name: 'Quick start', help: 'New users who made a dream, goal, step and task within 7 days of signing up' },
  pathFinished: { name: 'Path finished', help: 'Users who signed up 6 to 7 months ago and finished all 15 modules' },
  partnerAgreed: { name: 'Partner agreed', help: 'Users with a partner at the Agreed stage within 90 days of signing up' },
  weeklyTasksDone: { name: 'Weekly tasks done', help: 'Average Tasks done % over weeks with at least one task planned' },
  sessionTime: { name: 'Session time', help: 'Median minutes from opening a module to ticking its action step' },
  profileImproves: { name: 'Profile improves', help: 'Profile retakes with a higher total than the take before' },
  // V69 (DC-FR-10): Dream conversion.
  quickVision: { name: 'Quick vision', help: 'New users who made a dream, goal, step and backup path within 7 days of signing up' },
  focusChainDrop: { name: 'Focus barrier drop', help: 'Average fall of the focus barrier, 60 to 120 days after the first full check' },
  stepsDone: { name: 'Steps done', help: 'Average Steps done % over weeks with at least one step planned' },
  engines: { name: 'Engines', help: 'Active users with 3 or more engines in the month' },
  visionMapTime: { name: 'Vision map time', help: 'Median minutes from a new dream to its first step, in one sitting' },
  backupSwitches: { name: 'Backup paths used', help: 'Steps switched to their backup path in the month' },
  criticismChangesMade: { name: 'Changes made', help: 'Criticism entries with the change made in the month' },
  partnersAgreed: { name: 'Partners agreed', help: 'Partners that reached the Agreed stage in the month' },
  launchLAUNCH_PAD: { name: 'Launch pad', help: 'Users whose current dream is at this stage now' },
  launchLIFT_OFF: { name: 'Lift-off', help: 'Users whose current dream is at this stage now' },
  launchCLIMB: { name: 'Climb', help: 'Users whose current dream is at this stage now' },
  launchNEAR_ORBIT: { name: 'Near orbit', help: 'Users whose current dream is at this stage now' },
  launchORBIT: { name: 'Orbit', help: 'Users whose current dream is at this stage now' },
};

const SECTIONS: Record<string, string> = {
  wisdom: 'Wisdom',
  mentoring: 'Mentoring',
  dreamConversion: 'Dream conversion',
  shared: 'Shared',
};

function lastFullMonth(): string {
  const now = new Date();
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return `${month.getUTCFullYear()}-${String(month.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * V67 (GW-FR-14, D-67-4, BR-67-4): Growth metrics. The growth objectives for
 * one month as anonymous figures: never a name, email or entry, and nothing
 * built on fewer than 10 users.
 */
export function GrowthMetricsPage() {
  const { token } = useAuth();
  const [month, setMonth] = useState(lastFullMonth);
  const [report, setReport] = useState<GrowthMetricsReport | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      setReport(await getGrowthMetrics(token, month));
    } catch (caught) {
      setReport(null);
      if (caught instanceof ApiError && caught.status === 403) {
        setError(tr('You do not have access to this page.'));
      } else {
        setError(caught instanceof Error ? tr(caught.message) : tr('Unable to load Growth metrics.'));
      }
    }
  }, [token, month]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PageSection title={tr('Growth metrics')}
      subtitle={tr('How the growth tools are used, as figures across users. Never names, emails or entries.')}>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
          <TextField type="month" size="small" label={tr('Month')} value={month} sx={{ width: 200 }}
            onChange={(event) => event.target.value && setMonth(event.target.value)} />
          {report && (
            <Typography variant="body2" color="text.secondary">
              {tr('Active users: {count}', { count: report.activeUsers })} · {tr('Updated {time}', { time: adminDateTime(report.updatedAt) })}
            </Typography>
          )}
        </Stack>
        {error && <Alert severity="error">{error}</Alert>}
        {!report && !error && <Loading />}
        {report?.sections.map((section) => (
          <Card key={section.key} component="section" aria-label={tr(SECTIONS[section.key] ?? section.key)}>
            <CardContent>
              <Typography variant="subtitle1" component="h2" sx={{ mb: 1 }}>{tr(SECTIONS[section.key] ?? section.key)}</Typography>
              <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
                {section.metrics.map((metric) => <MetricTile key={metric.key} metric={metric} />)}
              </Box>
              {section.key === 'mentoring' && report.stageHistorySince && (
                <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                  {tr('Partner agreed')}: {tr('Users who signed up before {date} are left out.', { date: report.stageHistorySince.slice(0, 10) })}
                </Typography>
              )}
            </CardContent>
          </Card>
        ))}
        {report?.reminders && <ReminderWeeks weeks={report.reminders} />}
      </Stack>
    </PageSection>
  );
}

/** V87 (FR-87-32): what reminders did, by week and by channel. Below 10 people a figure is words, not a number. */
function ReminderWeeks({ weeks }: { weeks: ReminderWeek[] }) {
  const figure = (value: number | null | undefined) => value ?? tr('Too few users');
  return (
    <Card component="section" aria-label={tr('Reminders')}>
      <CardContent>
        <Typography variant="subtitle1" component="h2" sx={{ mb: 1 }}>{tr('Reminders')}</Typography>
        {weeks.length === 0 ? (
          <Typography variant="body2" color="text.secondary">{tr('No reminders were sent in the weeks of this month. Counts are kept for 90 days.')}</Typography>
        ) : (
          <>
            <Box sx={{ overflowX: 'auto' }} tabIndex={0} role="group" aria-label={tr('Reminders by week')}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{tr('Week from')}</TableCell>
                    <TableCell>{tr('Sent by')}</TableCell>
                    <TableCell align="right">{tr('Messages sent')}</TableCell>
                    <TableCell align="right">{tr('Actions used')}</TableCell>
                    <TableCell align="right">{tr('Came back within 24 hours')}</TableCell>
                    <TableCell align="right">{tr('Turned reminders off')}</TableCell>
                    <TableCell align="right">{tr('Chose fewer')}</TableCell>
                    <TableCell align="right">{tr('Paused reminders')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {weeks.map((row) => (
                    <TableRow key={`${row.week}-${row.channel}`}>
                      <TableCell component="th" scope="row">{formatDate(new Date(`${row.week}T00:00:00`))}</TableCell>
                      <TableCell>{row.channel === 'EMAIL' ? tr('Email') : tr('Device')}</TableCell>
                      <TableCell align="right">{figure(row.sent)}</TableCell>
                      <TableCell align="right">{figure(row.used)}</TableCell>
                      <TableCell align="right">{figure(row.cameBack)}</TableCell>
                      <TableCell align="right">{figure(row.turnedOff)}</TableCell>
                      <TableCell align="right">{figure(row.less)}</TableCell>
                      <TableCell align="right">{figure(row.paused)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
            <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
              {tr('A figure needs at least 10 people. Counts are kept for 90 days, without titles or text.')}
            </Typography>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function MetricTile({ metric }: { metric: GrowthMetric }) {
  const label = LABELS[metric.key] ?? { name: metric.key, help: '' };
  const value = metric.value == null ? null : formatValue(metric);
  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', p: 1.5 }}>
      <Typography variant="subtitle2">{tr(label.name)}</Typography>
      {label.help && <Typography variant="caption" color="text.secondary" component="div">{tr(label.help)}</Typography>}
      {metric.tooFew ? (
        <Typography variant="body2" sx={{ mt: 1 }}>{tr('Too few users (fewer than 10)')}</Typography>
      ) : (
        <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Typography variant="h6" component="p">{value ?? tr('Nothing to measure yet')}</Typography>
          {metric.unit !== 'COUNT' && metric.target != null && (
            <Typography variant="body2" color="text.secondary">
              {tr('Target: {target}', { target: metric.atMost ? `≤ ${formatNumber(metric.target ?? 0, metric.unit)}` : formatNumber(metric.target ?? 0, metric.unit) })}
            </Typography>
          )}
          {metric.met != null && (
            <Chip size="small" color={metric.met ? 'success' : 'warning'} label={metric.met ? tr('Target met') : tr('Below target')} />
          )}
        </Stack>
      )}
    </Box>
  );
}

function formatValue(metric: GrowthMetric): string {
  return formatNumber(metric.value ?? 0, metric.unit);
}

function formatNumber(value: number, unit: GrowthMetric['unit']): string {
  if (unit === 'PERCENT') return `${Math.round(value)}%`;
  if (unit === 'POINTS') return tr('{points} points', { points: Math.round(value * 10) / 10 });
  if (unit === 'MINUTES') return tr('{minutes} min', { minutes: Math.round(value * 10) / 10 });
  return String(Math.round(value));
}
