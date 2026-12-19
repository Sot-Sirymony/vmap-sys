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
import {
  disconnectApp,
  getConnectorStatus,
  stopCreatingShareLinks,
  stopSharingCriticism,
  stopSharingReflections,
  undoConnectorChange,
} from '../../api/connectorApi';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { ConnectorChange, ConnectorStatus } from '../../types/connector';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';

const RECORD_PATHS: Record<string, string> = { DREAM: '/dreams/', GOAL: '/goals/', STEP: '/steps/', TASK: '/tasks/' };

function changeLine(change: ConnectorChange): string {
  const item = change.recordCode ?? tr(change.recordKind === 'OBSTACLE' ? 'an obstacle' : 'an item');
  if (change.action === 'focused') return tr('{item} put on Today', { item });
  if (change.action === 'updated' || change.action === 'progress' || change.action === 'edited') return tr('{item} changed', { item });
  if (change.action === 'reordered') return tr('{item} reordered', { item });
  if (change.action === 'current') return tr('{item} made the current dream', { item });
  if (change.action === 'archived') return tr('{item} archived', { item });
  if (change.action === 'restored') return tr('{item} restored', { item });
  if (change.action === 'sent') return tr('{item} marked sent', { item });
  if (change.action === 'added') return tr('{item} added', { item });
  // V73: other actions on records, such as a habit checked or a day closed.
  return tr('{item} updated', { item });
}

/**
 * V72 (FR-72-07, FR-72-18, FR-72-20): the apps connected to this account,
 * Disconnect, and the last changes made through them ("via Claude").
 * V72.1 (FR-72.1-31): Undo on each change that can still be undone.
 * V73 (FR-73-27): "Stop sharing reflections" for an app that can read them;
 * it keeps its other permissions.
 * V74 (FR-74-27, FR-74-50): the same for share links and the criticism log.
 */
export function ConnectedAppsCard({ token }: { token: string | null }) {
  const [status, setStatus] = useState<ConnectorStatus | null>(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<number | null>(null);
  const [undoing, setUndoing] = useState<ConnectorChange | null>(null);
  const [notice, setNotice] = useState('');
  const [stopping, setStopping] = useState<number | null>(null);
  const [stoppingExtra, setStoppingExtra] = useState<{ id: number; which: 'sharing' | 'criticism' } | null>(null);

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

  const stopReflections = async (id: number) => {
    if (!token) return;
    setError('');
    setNotice('');
    try {
      await stopSharingReflections(token, id);
      setStopping(null);
      setNotice(tr('Claude can no longer read your private reflections.'));
      load();
    } catch (caught) {
      setStopping(null);
      setError(caught instanceof Error ? caught.message : tr('Could not stop sharing reflections.'));
    }
  };

  const stopExtra = async (id: number, which: 'sharing' | 'criticism') => {
    if (!token) return;
    setError('');
    setNotice('');
    try {
      await (which === 'sharing' ? stopCreatingShareLinks(token, id) : stopSharingCriticism(token, id));
      setStoppingExtra(null);
      setNotice(which === 'sharing'
        ? tr('Claude can no longer create share links.')
        : tr('Claude can no longer read your criticism log.'));
      load();
    } catch (caught) {
      setStoppingExtra(null);
      setError(caught instanceof Error ? caught.message : tr('Could not change the permission.'));
    }
  };

  const undo = async (change: ConnectorChange) => {
    if (!token) return;
    setError('');
    setNotice('');
    try {
      const result = await undoConnectorChange(token, change.id);
      setUndoing(null);
      setNotice(result.changes > 1
        ? tr('Undone: {count} changes.', { count: result.changes })
        : tr('Undone.'));
      load();
    } catch (caught) {
      setUndoing(null);
      setError(caught instanceof Error ? caught.message : tr('Could not undo the change.'));
    }
  };

  const archiveMissing = status?.apps.some((app) => app.scopes.includes('plan.write') && !app.scopes.includes('plan.archive')) ?? false;

  return (
    <Card component="section" aria-labelledby="connected-apps-heading">
      <CardHeader
        title={<Typography id="connected-apps-heading" variant="h6" component="h2">{tr('Connected apps')}</Typography>}
        subheader={tr('Apps such as Claude that can use your plan.')}
      />
      <CardContent>
        <Stack spacing={1.5}>
          {error && <Alert severity="error">{error}</Alert>}
          {notice && <Alert severity="success">{notice}</Alert>}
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
                  {app.scopes.includes('plan.archive')
                    ? tr('Can read, change and archive in your plan')
                    : app.scopes.includes('plan.write') ? tr('Can read and change your plan') : tr('Can read your plan')}
                  {' · '}
                  {tr('Connected {date}', { date: formatDate(new Date(app.connectedAt), { year: true }) })}
                  {app.lastUsedAt && ` · ${tr('Last used {date}', { date: formatDate(new Date(app.lastUsedAt), { year: true }) })}`}
                </Typography>
                {app.scopes.includes('reflections') && (
                  <Typography variant="body2" color="text.secondary">
                    {tr('Can read your private reflections')}
                    {' · '}
                    <Link component="button" type="button" variant="body2" onClick={() => setStopping(app.id)}>
                      {tr('Stop sharing reflections')}
                    </Link>
                  </Typography>
                )}
                {app.scopes.includes('criticism') && (
                  <Typography variant="body2" color="text.secondary">
                    {tr('Can read your criticism log')}
                    {' · '}
                    <Link component="button" type="button" variant="body2" onClick={() => setStoppingExtra({ id: app.id, which: 'criticism' })}>
                      {tr('Stop sharing the criticism log')}
                    </Link>
                  </Typography>
                )}
                {app.scopes.includes('sharing') && (
                  <Typography variant="body2" color="text.secondary">
                    {tr('Can create share links')}
                    {' · '}
                    <Link component="button" type="button" variant="body2" onClick={() => setStoppingExtra({ id: app.id, which: 'sharing' })}>
                      {tr('Stop creating share links')}
                    </Link>
                  </Typography>
                )}
              </Box>
              <Button variant="secondary" onClick={() => setConfirming(app.id)}>{tr('Disconnect')}</Button>
            </Stack>
          ))}
          {archiveMissing && (
            <Typography variant="body2" color="text.secondary">
              {tr('To let Claude archive and restore items, disconnect and connect again, and tick "Archive and restore items".')}
            </Typography>
          )}
          {status && status.recentChanges.length > 0 && (
            <>
              <Divider />
              <Typography variant="subtitle2" component="h3">{tr('Recent changes via Claude')}</Typography>
              <Box component="ul" sx={{ m: 0, pl: 3 }}>
                {status.recentChanges.map((change) => {
                  const path = RECORD_PATHS[change.recordKind];
                  const line = changeLine(change);
                  return (
                    <li key={change.id}>
                      <Typography variant="body2">
                        {path ? <Link component={RouterLink} to={`${path}${change.recordId}`}>{line}</Link> : line}
                        {' · '}
                        <Typography component="span" variant="body2" color="text.secondary">
                          {formatDate(new Date(change.changedAt), { year: true })}
                          {change.undoneAt && ` · ${tr('undone')}`}
                        </Typography>
                        {change.canUndo && !change.undoneAt && (
                          <>
                            {' · '}
                            <Link component="button" type="button" variant="body2" onClick={() => setUndoing(change)}>
                              {tr('Undo')}
                            </Link>
                          </>
                        )}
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
      {undoing && (
        <ConfirmDialog
          title={tr('Undo this change?')}
          message={undoing.batchId
            ? tr('This change was made together with others. Undo puts all of them back as they were.')
            : tr('The item goes back to how it was before Claude changed it.')}
          confirmLabel={tr('Undo')}
          onConfirm={() => void undo(undoing)}
          onClose={() => setUndoing(null)}
        />
      )}
      {stopping !== null && (
        <ConfirmDialog
          title={tr('Stop sharing reflections?')}
          message={tr('Claude can no longer read or write your journals, Daily Log reflections and growth logs. It keeps its other permissions. To share them again, disconnect and connect again.')}
          confirmLabel={tr('Stop sharing')}
          onConfirm={() => void stopReflections(stopping)}
          onClose={() => setStopping(null)}
        />
      )}
      {stoppingExtra !== null && (
        <ConfirmDialog
          title={stoppingExtra.which === 'sharing' ? tr('Stop creating share links?') : tr('Stop sharing the criticism log?')}
          message={stoppingExtra.which === 'sharing'
            ? tr('Claude can no longer create links that show your plan outside VMS. Links already made keep working until you revoke them. It keeps its other permissions.')
            : tr('Claude can no longer read or write your criticism log. It keeps its other permissions. To share it again, disconnect and connect again.')}
          confirmLabel={tr('Stop')}
          onConfirm={() => void stopExtra(stoppingExtra.id, stoppingExtra.which)}
          onClose={() => setStoppingExtra(null)}
        />
      )}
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
