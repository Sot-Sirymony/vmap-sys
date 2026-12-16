import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { getMonthlySummary } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { MonthlySummary } from '../../types/growth';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';

function shiftMonth(month: string, by: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + by, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * V66 (GS-FR-31): the generated monthly summary above the monthly review:
 * verses by life area, diligence, steps done, complete days, retake dates and
 * the goals that changed this month.
 */
export function MonthlySummaryPanel({ token, onStartReview }: { token: string; onStartReview: () => void }) {
  const { t } = useI18n();
  const [month, setMonth] = useState<string | undefined>(undefined);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setError('');
    getMonthlySummary(token, month)
      .then((next) => {
        if (live) setSummary(next);
      })
      .catch((failure: unknown) => {
        if (live) setError(failure instanceof Error ? failure.message : t('Unable to load the monthly summary.'));
      });
    return () => {
      live = false;
    };
  }, [token, month, t]);

  if (error) return <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>;
  if (!summary) return <Loading />;

  return (
    <Card component="section" aria-label={t('Monthly summary')} sx={{ mb: 2 }}>
      <CardContent>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <Typography variant="subtitle1" component="h2" sx={{ mr: 1 }}>{t('Month {month}', { month: summary.month })}</Typography>
          <Button variant="text" onClick={() => setMonth(shiftMonth(summary.month, -1))}>{t('Previous month')}</Button>
          <Button variant="text" onClick={() => setMonth(shiftMonth(summary.month, 1))}>{t('Next month')}</Button>
        </Stack>
        <Stack spacing={0.5} sx={{ mt: 1 }}>
          <Typography variant="body2">{t('Complete Daily Log days: {count}', { count: summary.completeDays })}</Typography>
          <Typography variant="body2">
            {t('Task diligence: {value}', { value: summary.taskDiligencePercent == null ? t('Not scored yet') : `${summary.taskDiligencePercent}%` })}
          </Typography>
          <Typography variant="body2">{t('Dream steps done: {count}', { count: summary.stepsDone })}</Typography>
          <Typography variant="body2">
            {t('Verses by life area')}:{' '}
            {summary.versesByLifeArea.length === 0
              ? t('none yet')
              : summary.versesByLifeArea.map((area) => `${area.name ?? t('No life area')} (${area.count})`).join(', ')}
          </Typography>
        </Stack>
        {summary.goalUpdates.length > 0 && (
          <>
            <Typography variant="body2" sx={{ mt: 2 }} color="text.secondary">{t('Goals that changed this month')}</Typography>
            <Stack component="ul" spacing={0.25} sx={{ pl: 2, m: 0 }}>
              {summary.goalUpdates.map((goal) => (
                <li key={goal.id}>
                  <Typography variant="body2">
                    {goal.title}: {goal.status}{goal.progressPercent == null ? '' : `, ${Math.round(Number(goal.progressPercent))}%`}
                  </Typography>
                </li>
              ))}
            </Stack>
          </>
        )}
        {summary.profileRetakeDue && (
          <Alert severity="info" sx={{ mt: 2 }}>
            {t('Your profile assessment is open to take.')} <Link component={RouterLink} to="/profile-assessment">{t('Take it')}</Link>
          </Alert>
        )}
        {summary.chainRetakeDue && (
          <Alert severity="info" sx={{ mt: 1 }}>
            {t('Your full chain check is open to take.')} <Link component={RouterLink} to="/assessment">{t('Take it')}</Link>
          </Alert>
        )}
        <Stack direction="row" sx={{ mt: 2 }}>
          <Button onClick={onStartReview}>{t('Write this month\'s review')}</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
