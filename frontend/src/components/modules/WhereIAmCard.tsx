import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { getWhereIAm } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { WhereIAm } from '../../types/growth';
import { formatDay } from '../../utils/formatDay';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { WhyThisOne } from './ModulesListHelpers';

/**
 * V107 (FR-107-28, FR-107-29, NFR-107-04): at most four lines, each with one way on. It is one request of its own: the
 * lessons below do not wait for it and work without it.
 */
export function WhereIAmCard({ token, changed }: Readonly<{ token: string; changed: number }>) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const [where, setWhere] = useState<WhereIAm | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setWhere(await getWhereIAm(token, language));
    } catch {
      setFailed(true);
    }
  }, [token, language]);

  useEffect(() => {
    void load();
    // `changed` counts the lessons finished on this page.
  }, [load, changed]);

  if (failed) return <ErrorMessage message={t('Where you are could not be loaded. The lessons below still work.')} onRetry={() => void load()} tryAgain />;
  if (!where) return null;

  const { nextLesson, weekAction, setbacksWithoutNextTry: setbacks, changesNotMade: changes, readyAgain } = where;
  if (!nextLesson && !weekAction && !setbacks && !changes && !readyAgain) return null;
  const go = (to: string, label: string) => <Link component={RouterLink} to={to} variant="body2">{label}</Link>;

  return (
    <Card component="section" aria-label={t('Where I am')}>
      <CardContent sx={{ display: 'grid', gap: 1.5 }}>
        <Typography variant="subtitle1" component="h2">{t('Where I am')}</Typography>
        {nextLesson && (
          <Line label={t('Next lesson')}>
            <Button onClick={() => navigate(`/modules/${nextLesson.number}`)}>{t('Open: {title}', { title: nextLesson.title })}</Button>
            <WhyThisOne token={token} />
          </Line>
        )}
        {weekAction && (
          <Line label={t('This week')}>
            <Typography variant="body2" component="span">{weekAction.text} · {weekAction.done ? t('Done') : t('Not done')}</Typography>
            {go('/chain-plans', t('Chain Plans'))}
          </Line>
        )}
        {setbacks + changes > 0 && (
          <Line label={t('Still open')}>
            {setbacks > 0 && go('/setbacks?status=OPEN', setbacks === 1 ? t('1 setback without a next try') : t('{count} setbacks without a next try', { count: setbacks }))}
            {changes > 0 && go('/criticism-log?change=open', changes === 1 ? t('1 change not made yet') : t('{count} changes not made yet', { count: changes }))}
          </Line>
        )}
        {readyAgain && (
          <Line label={t('Ready again')}>
            {go(readyAgain.check === 'FULL' ? '/assessment' : '/profile-assessment',
              readyAgain.check === 'FULL' ? t('Full check, since {date}', { date: formatDay(readyAgain.since) })
                : t('Profile Assessment, since {date}', { date: formatDay(readyAgain.since) }))}
          </Line>
        )}
      </CardContent>
    </Card>
  );
}

function Line({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <Box data-testid="where-line" sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.5 }}>
      <Typography variant="body2" component="span" sx={{ fontWeight: 600 }}>{label}</Typography>
      {children}
    </Box>
  );
}
