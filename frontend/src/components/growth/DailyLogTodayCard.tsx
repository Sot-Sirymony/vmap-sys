import { useEffect, useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router';
import { getDailyLog } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { DailyLog } from '../../types/growth';
import { Button } from '../common/Button';
import { useHideWisdom } from '../../hooks/useHideWisdom';

/**
 * V66 (GS-FR-08 to GS-FR-14): Today's way into the Daily Log, with how much of
 * today is done and the streak. Shows nothing when the log cannot be read.
 */
export function DailyLogTodayCard({ token }: { token: string }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [log, setLog] = useState<DailyLog | null>(null);
  const { hidden: hideWisdom } = useHideWisdom(token);

  useEffect(() => {
    let live = true;
    getDailyLog(token).then((next) => live && setLog(next)).catch(() => live && setLog(null));
    return () => {
      live = false;
    };
  }, [token]);

  // V67 (GW-FR-15): hidden with the wisdom tools; Today's top 3 and Next dream step stay.
  if (!log || hideWisdom) return null;
  const done = [log.read, log.captured, log.planned, log.reflected].filter(Boolean).length;
  return (
    <Card component="section" aria-label={t('Daily Log')}>
      <CardContent>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
          <Typography variant="body1" sx={{ flex: 1 }}>
            {log.complete
              ? t('Daily Log: today is complete. Streak: {count} day(s).', { count: log.streak })
              : t('Daily Log: {done} of 4 required steps done (read, capture, plan, reflect). Streak: {count} day(s).', { done, count: log.streak })}
          </Typography>
          {/* DESIGN.md: one primary per screen; on Today that is Plan my day. */}
          <Button variant="secondary" onClick={() => navigate('/daily-log')}>{t('Open the Daily Log')}</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
