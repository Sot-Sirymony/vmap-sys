import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from 'recharts';
import { getGrowthDashboard } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { GrowthDashboard, Measure } from '../../types/growth';
import { CHAIN_LABELS } from '../../utils/chains';
import { BAND_LABELS, LAUNCH_STAGE_LABELS } from '../../utils/growthContent';
import { ProgressBar } from '../common/ProgressBar';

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
 * and eight weeks of diligence and steps done. Shows nothing if it cannot load.
 */
export function GrowthDashboardPanel({ token }: { token: string }) {
  const { t } = useI18n();
  const [data, setData] = useState<GrowthDashboard | null>(null);

  useEffect(() => {
    let live = true;
    getGrowthDashboard(token).then((next) => live && setData(next)).catch(() => live && setData(null));
    return () => {
      live = false;
    };
  }, [token]);

  if (!data) return null;
  const week = data.thisWeek;
  const chart = data.weeks.map((point) => ({
    week: point.weekStart.slice(5),
    diligence: point.taskDiligencePercent ?? null,
    steps: point.stepsDonePercent ?? null,
  }));

  return (
    <Box component="section" aria-label={t('Growth')} sx={{ display: 'grid', gap: 2, mb: 2 }}>
      <Card>
        <CardContent>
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
        </CardContent>
      </Card>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        <MeasurePanel title={t('Wisdom-based management')} measures={data.wisdom} link="/daily-log" />
        <MeasurePanel title={t('Super-achiever management')} measures={data.mentoring} link="/modules" />
        <MeasurePanel title={t('Dream conversion system')} measures={data.dreamConversion} link="/steps" />
      </Box>
      <Card>
        <CardContent>
          <Typography variant="subtitle1" component="h2">{t('Last 8 weeks')}</Typography>
          <Box sx={{ height: 220 }} role="img" aria-label={t('Task diligence and planned steps done, by week')}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart} margin={{ top: 8, right: 16, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" fontSize={12} />
                <YAxis domain={[0, 100]} fontSize={12} />
                <RechartsTooltip />
                <Legend />
                <Line type="monotone" dataKey="diligence" name={t('Task diligence %')} stroke="var(--palette-primary-main, #1976d2)" connectNulls />
                <Line type="monotone" dataKey="steps" name={t('Planned steps done %')} stroke="var(--palette-success-main, #2e7d32)" connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

function MeasurePanel({ title, measures, link }: { title: string; measures: Measure[]; link: string }) {
  const { t } = useI18n();
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="subtitle2" component="h3">
          <Link component={RouterLink} to={link}>{title}</Link>
        </Typography>
        <Stack component="dl" spacing={0.5} sx={{ m: 0, mt: 1 }}>
          {measures.map((measure) => (
            <Stack key={measure.key} direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
              <Typography component="dt" variant="body2" color="text.secondary">{t(MEASURE_LABELS[measure.key] ?? measure.key)}</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600 }}>
                {measure.value ?? '—'}{measure.target != null ? ` / ${measure.target}` : ''}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
