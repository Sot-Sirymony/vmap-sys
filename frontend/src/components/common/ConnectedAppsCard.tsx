import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Divider from '@mui/material/Divider';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { disconnectApp, getConnectorStatus } from '../../api/connectorApi';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { ConnectorChange, ConnectorStatus } from '../../types/connector';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';

const RECORD_PATHS: Record<string, string> = { GOAL: '/goals/', STEP: '/steps/', TASK: '/tasks/' };

function changeLine(change: ConnectorChange): string {
  const item = change.recordCode ?? tr(change.recordKind === 'OBSTACLE' ? 'an obstacle' : 'an item');
  if (change.action === 'focused') return tr('{item} put on Today', { item });
  if (change.action === 'updated') return tr('{item} changed', { item });
  return tr('{item} added', { item });
}

/**
 * V72 (FR-72-07, FR-72-18, FR-72-20): the apps connected to this account,
 * Disconnect, and the last changes made through them ("via Claude").
 */
export function ConnectedAppsCard({ token }: { token: string | null }) {
  const [status, setStatus] = useState<ConnectorStatus | null>(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<number | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    getConnectorStatus(token)
      .then(setStatus)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : tr('Could not load connected apps.')));
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const disconnect = async (id: number) => {
    if (!token) return;
    setError('');
    try {
      await disconnectApp(token, id);
      setConfirming(null);
      load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not disconnect the app.'));
    }
  };

  return (
    <Card component="section" aria-labelledby="connected-apps-heading">
      <CardHeader
        title={<Typography id="connected-apps-heading" variant="h6" component="h2">{tr('Connected apps')}</Typography>}
        subheader={tr('Apps such as Claude that can use your plan.')}
      />
      <CardContent>
        <Stack spacing={1.5}>
          {error && <Alert severity="error">{error}</Alert>}
          {status && status.apps.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              {status.available ? tr('No apps are connected.') : tr('The Claude connector is not turned on for your account yet.')}
            </Typography>
          )}
          {status?.apps.map((app) => (
            <Stack key={app.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600 }}>{app.appName}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {app.scopes.includes('plan.write') ? tr('Can read and change your plan') : tr('Can read your plan')}
                  {' · '}
                  {tr('Connected {date}', { date: formatDate(new Date(app.connectedAt), { year: true }) })}
                  {app.lastUsedAt && ` · ${tr('Last used {date}', { date: formatDate(new Date(app.lastUsedAt), { year: true }) })}`}
                </Typography>
              </Box>
              <Button variant="secondary" onClick={() => setConfirming(app.id)}>{tr('Disconnect')}</Button>
            </Stack>
          ))}
          {status && status.recentChanges.length > 0 && (
            <>
              <Divider />
              <Typography variant="subtitle2" component="h3">{tr('Recent changes via Claude')}</Typography>
              <Box component="ul" sx={{ m: 0, pl: 3 }}>
                {status.recentChanges.map((change) => {
                  const path = RECORD_PATHS[change.recordKind];
                  const line = changeLine(change);
                  return (
                    <li key={`${change.changedAt}-${change.recordKind}-${change.recordId}-${change.action}`}>
                      <Typography variant="body2">
                        {path ? <Link component={RouterLink} to={`${path}${change.recordId}`}>{line}</Link> : line}
                        {' · '}
                        <Typography component="span" variant="body2" color="text.secondary">
                          {formatDate(new Date(change.changedAt), { year: true })}
                        </Typography>
                      </Typography>
                    </li>
                  );
                })}
              </Box>
            </>
          )}
          <Link component={RouterLink} to="/connect/claude">{tr('How to use VMS in Claude')}</Link>
        </Stack>
      </CardContent>
      {confirming !== null && (
        <ConfirmDialog
          title={tr('Disconnect this app?')}
          message={tr('It stops working at once. You can connect it again later from Claude.')}
          confirmLabel={tr('Disconnect')}
          danger
          onConfirm={() => void disconnect(confirming)}
          onClose={() => setConfirming(null)}
        />
      )}
    </Card>
  );
}
