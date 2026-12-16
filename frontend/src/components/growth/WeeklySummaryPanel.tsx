import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { getWeeklySummary } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { WeeklySummary } from '../../types/growth';
import { addDays } from '../../utils/growthContent';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';

const ENGINES: [keyof Omit<WeeklySummary['engines'], 'used'>, string][] = [
  ['productivity', 'Productivity'],
  ['partnering', 'Partnering'],
  ['persuasion', 'Persuasion'],
  ['persistence', 'Persistence'],
  ['time', 'Time'],
];

/**
 * V66 (GS-FR-30, D-66-12): the generated weekly summary, Monday to Sunday,
 * above the weekly review form. Its numbers come from the Daily Log, the top 3,
 * the plan and the private logs; the user writes only the reflection.
 */
export function WeeklySummaryPanel({ token, weekStart, onWeekChange, onStartReview }: {
  token: string;
  weekStart?: string;
  onWeekChange: (weekStart: string) => void;
  onStartReview: (summary: WeeklySummary) => void;
}) {
  const { t } = useI18n();
  const [summary, setSummary] = useState<WeeklySummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setError('');
    getWeeklySummary(token, weekStart)
      .then((next) => {
        if (live) setSummary(next);
      })
      .catch((failure: unknown) => {
        if (live) setError(failure instanceof Error ? failure.message : t('Unable to load the weekly summary.'));
      });
    return () => {
      live = false;
    };
  }, [token, weekStart, t]);

  if (error) return <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>;
  if (!summary) return <Loading />;

  const rows: [string, string][] = [
    [t('Complete Daily Log days'), t('{count} of 7', { count: summary.daysComplete })],
    [t('Verses saved'), String(summary.versesSaved)],
    [t('Task diligence'), summary.taskDiligencePercent == null ? t('Not scored yet') : `${summary.taskDiligencePercent}%`],
    [t('Dream steps done'), t('{done} of {planned} planned', { done: summary.stepsDone, planned: summary.stepsPlanned })],
    [t('Minutes on the dream'), String(summary.minutesOnDream)],
    [t('Module sessions'), String(summary.sessionsDone)],
    [t('Partner updates'), String(summary.partnerUpdates)],
    [t('Requests sent'), String(summary.requests)],
    [t('Attempts and setbacks'), t('{count} ({open} still open)', { count: summary.attempts, open: summary.openSetbacks })],
    [t('Criticism and character entries'), `${summary.criticismEntries} / ${summary.characterEntries}`],
    [t('Open relationship conflicts'), String(summary.openConflicts)],
    [t('Passion check'), summary.passionEnergy == null ? t('Not done') : t('{energy} of 5', { energy: summary.passionEnergy })],
  ];

  return (
    <Card component="section" aria-label={t('Weekly summary')} sx={{ mb: 2 }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Typography variant="subtitle1" component="h2" sx={{ mr: 1 }}>
            {t('Week of {start} to {end}', { start: summary.weekStart, end: summary.weekEnd })}
          </Typography>
          <Button variant="text" onClick={() => onWeekChange(addDays(summary.weekStart, -7))}>{t('Previous week')}</Button>
          <Button variant="text" onClick={() => onWeekChange(addDays(summary.weekStart, 7))}>{t('Next week')}</Button>
        </Stack>
        <Stack component="dl" spacing={0.5} sx={{ mt: 1, mb: 0 }}>
          {rows.map(([label, value]) => (
            <Stack key={label} direction="row" spacing={1}>
              <Typography component="dt" variant="body2" sx={{ minWidth: 240 }} color="text.secondary">{label}</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0 }}>{value}</Typography>
            </Stack>
          ))}
        </Stack>
        <Stack direction="row" spacing={1} sx={{ mt: 2, alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Typography variant="body2">{t('Engines used: {used} of 5', { used: summary.engines.used })}</Typography>
          {ENGINES.map(([key, label]) => (
            <Chip key={key} size="small" color={summary.engines[key] ? 'success' : 'default'}
              variant={summary.engines[key] ? 'filled' : 'outlined'} label={`${summary.engines[key] ? '✓' : '○'} ${t(label)}`} />
          ))}
        </Stack>
        {summary.stepsWithoutBackup.length > 0 && (
          <Alert severity="info" sx={{ mt: 2 }}>
            {t('{count} open step(s) of your current dream have no backup path.', { count: summary.stepsWithoutBackup.length })}{' '}
            <Link component={RouterLink} to="/steps">{t('Add a backup path')}</Link>
          </Alert>
        )}
        {summary.gapsWithoutSource.length > 0 && (
          <Alert severity="info" sx={{ mt: 1 }}>
            {t('{count} gap(s) still need a source.', { count: summary.gapsWithoutSource.length })}{' '}
            <Link component={RouterLink} to="/strengths">{t('Find a source')}</Link>
          </Alert>
        )}
        <Stack direction="row" spacing={2} sx={{ mt: 2, alignItems: 'center' }}>
          <Button onClick={() => onStartReview(summary)}>{t('Write this week\'s review')}</Button>
          {!summary.sundayOpen && (
            <Typography variant="body2" color="text.secondary">
              {t('The top verse and next week\'s focus open on Sunday.')}
            </Typography>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
