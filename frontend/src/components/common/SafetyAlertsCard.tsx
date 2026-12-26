import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CardHeader from '@mui/material/CardHeader';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { acknowledgeAiSafetyAlert, listAiSafetyAlerts } from '../../api/aiApi';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { AiSafetyAlert } from '../../types/vision';
import { Button } from './Button';
import { ErrorMessage } from './ErrorMessage';

/**
 * V9 (AI-NFR-09, D-5): participants whose Dream Coach message looked like a
 * crisis. Shows who and when, never what they wrote. Hidden when there are none.
 * V104 (FR-104-08, FR-104-09): a failure to load is always said, every open
 * alert shows, the oldest first, and the checked ones wait behind a button.
 */
export function SafetyAlertsCard({ token }: { token: string | null }) {
  const [alerts, setAlerts] = useState<AiSafetyAlert[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) {
      return;
    }
    try {
      setAlerts(await listAiSafetyAlerts(token));
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAcknowledge(id: number) {
    if (!token) {
      return;
    }
    setError('');
    try {
      await acknowledgeAiSafetyAlert(token, id);
      await load();
    } catch (ackError) {
      setError(ackError instanceof Error ? tr(ackError.message) : tr('Unable to save this.'));
    }
  }

  const oldestFirst = [...alerts].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const open = oldestFirst.filter((alert) => !alert.acknowledgedAt);
  const earlier = oldestFirst.filter((alert) => alert.acknowledgedAt).reverse();
  const failure = loadFailed
    ? <ErrorMessage message={tr('Wellbeing alerts could not be loaded. There may be one waiting.')} tryAgain onRetry={() => void load()} />
    : null;
  if (alerts.length === 0) {
    return failure;
  }

  return (
    <>
      {failure}
      <Card component="section" aria-label={tr('Wellbeing alerts')}>
        <CardHeader
          title={tr('Wellbeing alerts')}
          subheader={open.length > 0
            ? tr('Someone wrote something in the Dream Coach that may mean they are in crisis. They were shown help lines. Please check in with them soon. The message itself stays private.')
            : tr('No open alerts.')}
        />
        <CardContent>
          <Stack spacing={1}>
            {error && <Alert severity="error">{error}</Alert>}
            {[...open, ...(showEarlier ? earlier : [])].map((alert) => (
              <Box key={alert.id} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                {!alert.acknowledgedAt && <Chip size="small" color="error" label={tr('New')} />}
                <Link component={RouterLink} to={`/coach/participants/${alert.participantId}`} sx={{ fontWeight: 600 }}>
                  {alert.participantName}
                </Link>
                <Typography variant="body2" color="text.secondary">
                  {alert.cohortName ? `${alert.cohortName} · ` : ''}{formatDate(new Date(alert.createdAt), { weekday: true })}
                </Typography>
                {alert.acknowledgedAt
                  ? <Typography variant="caption" color="text.secondary">{tr('Checked in')}</Typography>
                  : <Button variant="secondary" onClick={() => void handleAcknowledge(alert.id)}>{tr('I have checked in')}</Button>}
              </Box>
            ))}
            {earlier.length > 0 && (
              <Box>
                <Button variant="text" aria-expanded={showEarlier} onClick={() => setShowEarlier((current) => !current)}>
                  {showEarlier ? tr('Hide earlier alerts') : tr('Show earlier alerts ({count})', { count: earlier.length })}
                </Button>
              </Box>
            )}
          </Stack>
        </CardContent>
      </Card>
    </>
  );
}
