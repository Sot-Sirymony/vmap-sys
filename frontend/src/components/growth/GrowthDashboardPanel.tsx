import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts';
import { getGrowthDashboard } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import type { GrowthDashboard, Measure } from '../../types/growth';
import { CHAIN_LABELS } from '../../utils/chains';
import { BAND_LABELS, LAUNCH_STAGE_LABELS } from '../../utils/growthContent';
import { ProgressBar } from '../common/ProgressBar';

/** V78 (FR-78-03, R2-006): sections divided by space and a thin line, not stacked cards. */
const sectionSx = { pt: 2, borderTop: '1px solid var(--divider)' } as const;

const MEASURE_LABELS: Record<string, string> = {
  daysComplete: 'Complete Daily Log days this week',
  streak: 'Streak (days)',
  versesSaved: 'Verses saved this week',
  sessionsDone: 'Module sessions done',
  partnersAgreed: 'Partners agreed',
  requests: 'Requests sent this week',
  taskDiligencePercent: 'Task diligence %',
  stepsDonePercent: 'Planned steps done %',
  stepsWithoutBackup: 'Open steps with no backup path',
};

/**
 * V66 (GS-FR-32, BR-09): the dashboard's growth view: the current dream's
 * launch stage, this week, the three framework panels against their targets
 * and, from V67 (GW-FR-12), a Routine chart and a Progress chart over 12 weeks.
 * Hide the wisdom tools (GW-FR-15) hides the Wisdom panel and the Routine chart.
 * Shows nothing if it cannot load.
 */
export function GrowthDashboardPanel({ token }: { token: string }) {
  const { t } = useI18n();
  const [data, setData] = useState<GrowthDashboard | null>(null);
  const { hidden: hideWisdom } = useHideWisdom(token);
  const [hiddenLines, setHiddenLines] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    getGrowthDashboard(token).then((next) => live && setData(next)).catch(() => live && setData(null));
    return () => {
      live = false;
    };
  }, [token]);

  if (!data) return null;
  const week = data.thisWeek;
  // V67 (GW-FR-12): 12 weeks, the current week last and labelled "This week"; nothing to measure is a gap.
  const chart = data.weeks.map((point, index) => ({
    week: index === data.weeks.length - 1 ? t('This week') : point.weekStart.slice(5),
    days: point.completeDays ?? 0,
    diligence: point.taskDiligencePercent ?? null,
    steps: point.stepsDonePercent ?? null,
    tasks: point.tasksDonePercent ?? null,
  }));
  // An empty 12 weeks drew bare axes; say so in words instead.
  const hasRoutine = chart.some((point) => point.days > 0);
  const hasProgress = chart.some((point) => point.diligence != null || point.steps != null || point.tasks != null);
  const toggleLine = (key: string) => setHiddenLines((current) => (current.includes(key)
    ? current.filter((item) => item !== key) : [...current, key]));

  return (
    <Box component="section" aria-label={t('Growth')} sx={{ display: 'grid', gap: 2, mb: 2 }}>
      <Box sx={sectionSx}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle1" component="h2">
                {data.currentDreamTitle
                  ? t('Current dream: {title}', { title: data.currentDreamTitle })
                  : t('No current dream yet')}
              </Typography>
              {data.currentDreamTitle ? (
                <>
                  <Typography variant="body2">
                    {t('{stage}: {done} of {total} goals done', {
                      stage: t(LAUNCH_STAGE_LABELS[data.launchStage.stage]), done: data.launchStage.goalsDone, total: data.launchStage.goalsTotal,
                    })}
                  </Typography>
                  <ProgressBar value={data.launchStage.percent} />
                </>
              ) : (
                <Link component={RouterLink} to="/dreams">{t('Choose your current dream')}</Link>
              )}
            </Box>
            <Box>
              <Typography variant="body2">
                {t('This week: {days} complete days, diligence {diligence}, {done} of {planned} planned steps done', {
                  days: week.daysComplete,
                  diligence: week.taskDiligencePercent == null ? t('not scored') : `${week.taskDiligencePercent}%`,
                  done: week.stepsDone,
                  planned: week.stepsPlanned,
                })}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {[
                  data.profileBand ? t('Profile: {band}', { band: t(BAND_LABELS[data.profileBand]) }) : null,
                  data.focusChain ? t('Focus chain: {chain}', { chain: t(CHAIN_LABELS[data.focusChain]) }) : null,
                ].filter(Boolean).join(' · ')}
              </Typography>
            </Box>
          </Stack>
      </Box>
      <Box sx={{ ...sectionSx, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: hideWisdom ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)' } }}>
        {!hideWisdom && <MeasurePanel title={t('Wisdom-based management')} measures={data.wisdom} link="/daily-log" />}
        <MeasurePanel title={t('Super-achiever management')} measures={data.mentoring} link="/modules" />
        <MeasurePanel title={t('Dream conversion system')} measures={data.dreamConversion} link="/steps" />
      </Box>
      <Box sx={{ ...sectionSx, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: hideWisdom ? '1fr' : 'repeat(2, 1fr)' } }}>
        {!hideWisdom && (
          <Box component="section" aria-label={t('Routine')}>
              <Typography variant="subtitle1" component="h2">{t('Routine')}</Typography>
              <Typography variant="body2" color="text.secondary">
                {t('Streak: {days} days', { days: data.streak })} · {t('Longest streak: {days} days', { days: data.longestStreak ?? 0 })}
              </Typography>
              {!hasRoutine ? (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                  {t('No complete Daily Log days in the last 12 weeks yet.')}{' '}
                  <Link component={RouterLink} to="/daily-log">{t('Open the Daily Log')}</Link>
                </Typography>
              ) : (
              <Box sx={{ height: 220 }} role="img" aria-label={t('Complete Daily Log days per week, last 12 weeks')}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" fontSize={12} />
                    <YAxis domain={[0, 7]} allowDecimals={false} fontSize={12} />
                    <RechartsTooltip />
                    <Bar dataKey="days" name={t('Complete days')} fill="var(--palette-primary-main, #1976d2)" />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
              )}
          </Box>
        )}
        <Box component="section" aria-label={t('Progress')}>
            <Typography variant="subtitle1" component="h2">{t('Progress')}</Typography>
            {!hasProgress ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                {t('Nothing to chart yet. Lines appear once a week has planned steps or tasks.')}
              </Typography>
            ) : (
            <>
            <Typography variant="body2" color="text.secondary">{t('Last 12 weeks. Tap a legend item to hide or show its line.')}</Typography>
            <Box sx={{ height: 220 }} role="img" aria-label={t('Task diligence and steps done, by week')}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" fontSize={12} />
                  <YAxis domain={[0, 100]} unit="%" fontSize={12} />
                  <RechartsTooltip />
                  <Legend onClick={(entry) => toggleLine(String(entry.dataKey))} wrapperStyle={{ cursor: 'pointer' }} />
                  <Line type="monotone" dataKey="diligence" name={t('Task diligence %')} hide={hiddenLines.includes('diligence')}
                    stroke="var(--palette-primary-main, #1976d2)" />
                  <Line type="monotone" dataKey="steps" name={t('Steps done %')} hide={hiddenLines.includes('steps')}
                    stroke="var(--palette-success-main, #2e7d32)" />
                  {/* V68 GM-FR-09: planned tasks done each week. */}
                  <Line type="monotone" dataKey="tasks" name={t('Tasks done %')} hide={hiddenLines.includes('tasks')}
                    stroke="var(--palette-warning-main, #ed6c02)" strokeDasharray="4 3" />
                </LineChart>
              </ResponsiveContainer>
            </Box>
            </>
            )}
        </Box>
      </Box>
    </Box>
  );
}

/**
 * V78 (FR-78-04): a figure and its target in words, so "2 / 1" is not read as a fraction.
 */
export function measureText(measure: Measure, t: (key: string, vars?: Record<string, string | number>) => string): string {
  if (measure.value == null) {
    return measure.target != null ? t('Not measured yet, target {target}', { target: measure.target }) : t('Not measured yet');
  }
  return measure.target != null
    ? t('{value}, target {target}', { value: measure.value, target: measure.target })
    : String(measure.value);
}

function MeasurePanel({ title, measures, link }: { title: string; measures: Measure[]; link: string }) {
  const { t } = useI18n();
  return (
    <Box>
        <Typography variant="subtitle2" component="h3">
          <Link component={RouterLink} to={link}>{title}</Link>
        </Typography>
        <Stack component="dl" spacing={0.5} sx={{ m: 0, mt: 1 }}>
          {measures.map((measure) => (
            <Stack key={measure.key} direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
              <Typography component="dt" variant="body2" color="text.secondary">{t(MEASURE_LABELS[measure.key] ?? measure.key)}</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600 }}>
                {measureText(measure, t)}
              </Typography>
            </Stack>
          ))}
        </Stack>
    </Box>
  );
}
