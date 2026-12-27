import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import { useIsPhone } from '../../hooks/useScreenSize';
import type { GrowthDashboard, Measure } from '../../types/growth';
import { CHAIN_LABELS } from '../../utils/chains';
import { BAND_LABELS } from '../../utils/growthContent';
import { RoutineChart } from '../dashboard/charts';
import { cardSurface } from '../dashboard/surface';
import { growthWeeks } from './growthWeeks';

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

/** Diligence and steps done have no value until a week is planned. */
const isUnmeasured = (measure: Measure) => measure.value == null;

/**
 * V66 (GS-FR-32, BR-09): this week, the three framework panels against their
 * targets and, from V67 (GW-FR-12), a Routine chart over 12 weeks. Hide the
 * wisdom tools (GW-FR-15) hides the Wisdom panel and the Routine chart.
 * V102 (FR-102-18): the content of the topic Habits and growth; the current
 * dream moved to the first screen and the Progress chart to its own topic.
 */
export function GrowthDashboardPanel({ data, hideWisdom }: Readonly<{ data: GrowthDashboard; hideWisdom: boolean }>) {
  const { t } = useI18n();
  const week = data.thisWeek;
  const weeks = growthWeeks(data);
  const wisdom = hideWisdom ? [] : data.wisdom;
  const waiting = [...wisdom, ...data.mentoring, ...data.dreamConversion].filter(isUnmeasured);
  const measured = (measures: Measure[]) => measures.filter((measure) => !isUnmeasured(measure));
  const waitingNames = waiting.map((measure) => `${t(MEASURE_LABELS[measure.key] ?? measure.key)}${measure.target == null ? '' : ` (${t('target {target}', { target: measure.target })})`}`).join(', ');

  return (
    <Box component="section" aria-labelledby="growth-week" sx={{ ...cardSurface, display: 'grid', gap: 2 }}>
      <Box>
        <Typography variant="subtitle1" component="h3" id="growth-week">{t('This week')}</Typography>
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
            data.focusChain ? t('Focus barrier: {chain}', { chain: t(CHAIN_LABELS[data.focusChain]) }) : null,
          ].filter(Boolean).join(' · ')}
        </Typography>
      </Box>
      <Box sx={{ ...sectionSx, display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: hideWisdom ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)' } }}>
        {!hideWisdom && <MeasurePanel title={t('Wisdom-based management')} measures={measured(data.wisdom)} link="/daily-log" />}
        <MeasurePanel title={t('Super-achiever management')} measures={measured(data.mentoring)} link="/modules" />
        <MeasurePanel title={t('Dream conversion system')} measures={measured(data.dreamConversion)} link="/steps" />
      </Box>
      {/* V102 (FR-102-20): figures with nothing to measure yet share one line. */}
      {waiting.length > 0 && (
        <Typography variant="body2" color="text.secondary">
          {t(weeks.slice(0, -1).some((point) => point.steps != null)
            ? '{n} figure(s) start when you plan this week: {names}.'
            : '{n} figure(s) start when you plan your first week: {names}.', { n: waiting.length, names: waitingNames })}{' '}
          <Link component={RouterLink} to="/tasks?view=week">{t('Plan your week')}</Link>
        </Typography>
      )}
      {!hideWisdom && (
        <Box component="section" aria-labelledby="growth-routine" sx={sectionSx}>
          <Typography variant="subtitle1" component="h3" id="growth-routine">{t('Routine')}</Typography>
          <Typography variant="body2" color="text.secondary">
            {t('Streak: {days} days', { days: data.streak })} · {t('Longest streak: {days} days', { days: data.longestStreak ?? 0 })}
          </Typography>
          {weeks.some((point) => point.days > 0) ? <RoutineChart weeks={weeks} /> : (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {t('No complete Daily Log days in the last 12 weeks yet.')}{' '}
              <Link component={RouterLink} to="/daily-log">{t('Open the Daily Log')}</Link>
            </Typography>
          )}
        </Box>
      )}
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

/** V89 (FR-89-17): the same words under a measure's label on a phone, "Not measured yet · target 70". */
function phoneMeasureText(measure: Measure, t: (key: string, vars?: Record<string, string | number>) => string): string {
  const value = measure.value == null ? t('Not measured yet') : String(measure.value);
  return measure.target == null ? value : `${value} · ${t('target {target}', { target: measure.target })}`;
}

function MeasurePanel({ title, measures, link }: { title: string; measures: Measure[]; link: string }) {
  const { t } = useI18n();
  const phone = useIsPhone();
  return (
    <Box>
        <Typography variant="subtitle2" component="h4">
          <Link component={RouterLink} to={link} className="dash-link">{title}</Link>
        </Typography>
        <Stack component="dl" spacing={0.5} sx={{ m: 0, mt: 1 }}>
          {measures.map((measure) => (
            <Stack key={measure.key} direction={phone ? 'column' : 'row'} spacing={phone ? 0 : 1} sx={{ justifyContent: 'space-between' }}>
              <Typography component="dt" variant="body2" color="text.secondary">{t(MEASURE_LABELS[measure.key] ?? measure.key)}</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600 }}>
                {phone ? phoneMeasureText(measure, t) : measureText(measure, t)}
              </Typography>
            </Stack>
          ))}
        </Stack>
    </Box>
  );
}
