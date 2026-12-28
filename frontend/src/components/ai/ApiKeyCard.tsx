import { type FormEvent, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { removeAiApiKey, saveAiApiKey, testAiConnection } from '../../api/aiSettingsApi';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { AiSettings } from '../../types/vision';
import { Button } from '../common/Button';
import { SavedNote, SaveKind } from '../common/SaveKind';
import { isStepUpCancelled, useStepUp } from '../step-up/useStepUp';
import { failureText } from '../../utils/formErrors';

/** The field "AI is off. Add a key first." leads to (V119, FR-119-22). */
export const API_KEY_FIELD = 'ai-api-key';

/** `onTyped` says only that a key was typed, never the key (FR-119-05). */
export function ApiKeyCard({ settings, token, onChanged, onTyped }: Readonly<{
  settings: AiSettings; token: string; onChanged: (next: AiSettings) => void; onTyped: (typed: boolean) => void;
}>) {
  const stepUp = useStepUp(token);
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const typed = apiKey !== '';
  useEffect(() => onTyped(typed), [typed, onTyped]);

  async function run(action: () => Promise<AiSettings>, fallback: string) {
    setBusy(true);
    setError('');
    setDone('');
    try {
      onChanged(await action());
      return true;
    } catch (actionError) {
      if (!isStepUpCancelled(actionError)) {
        setError(failureText(actionError, tr(fallback)));
      }
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    // V20 SV-FR-07: a fresh "Verify it's you" code every time.
    if (await run(() => stepUp.protect('ADMIN_AI_KEY', (code) => saveAiApiKey(token, apiKey.trim(), code)), 'Unable to save the key.')) {
      setApiKey('');
      setDone(tr('the key'));
    }
  }

  function handleRemove() {
    if (window.confirm(tr('Remove the saved API key? AI features stop until a new key is added.'))) {
      void run(() => stepUp.protect('ADMIN_AI_KEY', (code) => removeAiApiKey(token, code)), 'Unable to remove the key.');
    }
  }

  const sourceLabel = settings.keySource === 'DATABASE'
    ? tr('Saved here')
    : settings.keySource === 'ENVIRONMENT' ? tr('From the server setting ANTHROPIC_API_KEY') : tr('No key yet');

  return (
    <Card component="section" aria-label={tr('Claude API key')}>
      <CardHeader
        title={tr('Claude API key')}
        subheader={tr('Stored encrypted on the server. It is never shown again, only its last four characters.')}
      />
      <CardContent>
        <Stack spacing={1.5}>
          <SaveKind atOnce />
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Chip size="small" color={settings.keySource === 'NONE' ? 'default' : 'primary'} label={sourceLabel} />
            {settings.apiKeyLast4 && <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>sk-ant-…{settings.apiKeyLast4}</Typography>}
            {settings.keySource === 'DATABASE' && settings.apiKeyUpdatedAt && (
              <Typography variant="caption" color="text.secondary">
                {tr('Saved {date}', { date: formatDate(new Date(settings.apiKeyUpdatedAt)) })}
                {settings.apiKeyUpdatedBy ? ` · ${settings.apiKeyUpdatedBy}` : ''}
              </Typography>
            )}
          </Box>
          {!settings.keyReadable && (
            <Alert severity="warning">
              {tr('The saved key can no longer be read, probably because the server\'s encryption key changed. Enter it again.')}
            </Alert>
          )}
          <Box component="form" onSubmit={(event) => void handleSave(event)} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <TextField
              size="small"
              type="password"
              autoComplete="off"
              placeholder="sk-ant-…"
              value={apiKey}
              onChange={(event) => { setApiKey(event.target.value); setDone(''); }}
              sx={{ flex: '1 1 220px', minWidth: 0 }}
              slotProps={{ htmlInput: { id: API_KEY_FIELD, 'aria-label': tr('New API key'), maxLength: 300 } }}
            />
            <Button type="submit" variant="secondary" disabled={busy || apiKey.trim().length < 20}>
              {settings.keySource === 'DATABASE' ? tr('Replace key') : tr('Save key')}
            </Button>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="secondary" disabled={busy || settings.keySource === 'NONE'} onClick={() => void run(() => testAiConnection(token), 'Unable to test the connection.')}>
              {busy ? tr('Checking…') : tr('Test connection')}
            </Button>
            {settings.keySource === 'DATABASE' && (
              <Button variant="secondary" disabled={busy} onClick={handleRemove}>{tr('Remove key')}</Button>
            )}
          </Box>
          {settings.lastTestAt && (
            <Alert severity={settings.lastTestOk ? 'success' : 'error'}>
              {tr(settings.lastTestMessage ?? '')}
              {` · ${formatDate(new Date(settings.lastTestAt))}`}
            </Alert>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          <SavedNote text={done} />
          <Typography variant="caption" color="text.secondary">
            {tr('Create a key in the Claude Console at console.anthropic.com, under API keys. The test only looks up the model, so it costs nothing.')}
          </Typography>
        </Stack>
      </CardContent>
      {stepUp.dialog}
    </Card>
  );
}
