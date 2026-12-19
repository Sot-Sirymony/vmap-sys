import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  addConnectorPilotUser, createConnectorClient, disableConnectorClient, getConnectorAdminSettings, getConnectorClients,
  removeConnectorPilotUser, setConnectorMode,
} from '../../api/connectorApi';
import { tr } from '../../i18n/translate';
import type { ConnectorAdminSettings, ConnectorClient, ConnectorMode, CreatedConnectorClient } from '../../types/connector';
import { Button } from '../common/Button';

/**
 * V72 (FR-72-09, Q-72-02, Q-72-04): the Claude connector switch. Off, Pilot
 * (admins and the listed accounts) or Everyone, the pilot list, and fixed app
 * clients for a Claude Team or Enterprise owner. Admins change; roles with
 * "View security log" read.
 */
export function ClaudeConnectorAdminCard({ token, canChange }: { token: string | null; canChange: boolean }) {
  const [settings, setSettings] = useState<ConnectorAdminSettings | null>(null);
  const [clients, setClients] = useState<ConnectorClient[]>([]);
  const [email, setEmail] = useState('');
  const [clientName, setClientName] = useState('');
  const [created, setCreated] = useState<CreatedConnectorClient | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setSettings(await getConnectorAdminSettings(token));
      setClients(await getConnectorClients(token));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not load the Claude connector settings.'));
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Something went wrong. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (!token) return null;
  const readOnly = !canChange || busy;

  return (
    <Card component="section" aria-labelledby="claude-connector-heading">
      <CardContent>
        <Typography id="claude-connector-heading" variant="h6" component="h2">{tr('Claude connector')}</Typography>
        <Typography variant="body2" color="text.secondary">
          {tr('Lets people connect Claude to their own plan. Each person signs in and chooses what Claude may do.')}
        </Typography>
        {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
        {settings && (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <RadioGroup
              value={settings.mode}
              onChange={(event) => void run(async () => setSettings(await setConnectorMode(token, event.target.value as ConnectorMode)))}
            >
              <FormControlLabel value="OFF" disabled={readOnly} control={<Radio />}
                label={tr('Off: nobody can connect, and connected apps stop at once')} />
              <FormControlLabel value="PILOT" disabled={readOnly} control={<Radio />}
                label={tr('Pilot: admins and the people listed below')} />
              <FormControlLabel value="ALL" disabled={readOnly} control={<Radio />} label={tr('Everyone')} />
            </RadioGroup>
            <Typography variant="body2">
              {tr('Address to paste in Claude:')} <Box component="code" sx={{ wordBreak: 'break-all' }}>{settings.mcpUrl}</Box>
            </Typography>

            <Divider />
            <Typography variant="subtitle1" component="h3">{tr('Pilot list')}</Typography>
            {settings.pilotUsers.length === 0 && (
              <Typography variant="body2" color="text.secondary">{tr('Nobody is on the pilot list yet.')}</Typography>
            )}
            {settings.pilotUsers.map((pilot) => (
              <Stack key={pilot.userId} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="body2" sx={{ flex: 1 }}>{pilot.fullName ?? pilot.email} · {pilot.email}</Typography>
                {canChange && (
                  <Button variant="text" disabled={busy}
                    onClick={() => void run(async () => setSettings(await removeConnectorPilotUser(token, pilot.userId)))}>
                    {tr('Remove')}
                  </Button>
                )}
              </Stack>
            ))}
            {canChange && (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField size="small" type="email" label={tr('Email address')} value={email}
                  onChange={(event) => setEmail(event.target.value)} sx={{ flex: 1 }} />
                <Button variant="secondary" disabled={busy || email.trim() === ''}
                  onClick={() => void run(async () => { setSettings(await addConnectorPilotUser(token, email.trim())); setEmail(''); })}>
                  {tr('Add to pilot')}
                </Button>
              </Stack>
            )}

            <Divider />
            <Typography variant="subtitle1" component="h3">{tr('Fixed app clients')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {tr('Only needed when a Claude Team or Enterprise owner asks for a client ID and secret. Claude can also register itself.')}
            </Typography>
            {clients.map((client) => (
              <Stack key={client.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {client.name}{client.disabled ? ` · ${tr('Turned off')}` : ''}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>{client.clientId}</Typography>
                </Box>
                {canChange && !client.disabled && (
                  <Button variant="text" disabled={busy}
                    onClick={() => void run(async () => { await disableConnectorClient(token, client.id); setClients(await getConnectorClients(token)); })}>
                    {tr('Turn off')}
                  </Button>
                )}
              </Stack>
            ))}
            {created && (
              <Alert severity="success" onClose={() => setCreated(null)}>
                <Typography variant="body2">{tr('Copy the secret now. It is not shown again.')}</Typography>
                <Typography variant="body2">{tr('Client ID')}: <code>{created.client.clientId}</code></Typography>
                <Typography variant="body2">{tr('Client secret')}: <code>{created.clientSecret}</code></Typography>
              </Alert>
            )}
            {canChange && (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField size="small" label={tr('Client name')} value={clientName}
                  onChange={(event) => setClientName(event.target.value)} sx={{ flex: 1 }} />
                <Button variant="secondary" disabled={busy || clientName.trim() === ''}
                  onClick={() => void run(async () => {
                    setCreated(await createConnectorClient(token, clientName.trim()));
                    setClientName('');
                    setClients(await getConnectorClients(token));
                  })}>
                  {tr('Make a client')}
                </Button>
              </Stack>
            )}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
