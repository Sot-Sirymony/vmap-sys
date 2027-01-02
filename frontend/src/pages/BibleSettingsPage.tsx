import { type FormEvent, useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { getBibleSettings, removeBibleAppKey, saveBibleAppKey, testBibleConnection, updateBibleSettings } from '../api/bibleSettingsApi';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { SavedNote, SaveKind } from '../components/common/SaveKind';
import { isStepUpCancelled, useStepUp } from '../components/step-up/useStepUp';
import { formatDate } from '../i18n/formatDate';
import { tr } from '../i18n/translate';
import type { BibleSettings } from '../types/bibleSettings';
import { failureText } from '../utils/formErrors';
import { can } from '../utils/permissions';
import { PageSection } from './PageSection';

/**
 * V140 (FR-140-01 to FR-140-07): an admin saves, replaces, removes and tests the YouVersion app key without a
 * redeploy. The key is sent once, stored encrypted, and only its last four characters come back.
 */
export function BibleSettingsPage() {
  const { token, user } = useAuth();
  const isAdmin = can(user, 'MANAGE_AI_SETTINGS');
  const stepUp = useStepUp(token ?? '');
  const [settings, setSettings] = useState<BibleSettings | null>(null);
  const [appKey, setAppKey] = useState('');
  const [versionId, setVersionId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const show = useCallback((next: BibleSettings) => {
    setSettings(next);
    setVersionId(String(next.khmerVersionId));
  }, []);

  async function run(action: () => Promise<BibleSettings>, fallback: string) {
    setBusy(true);
    setError('');
    setDone('');
    try {
      show(await action());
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

  useEffect(() => {
    if (token && isAdmin) {
      getBibleSettings(token).then(show).catch((loadError: unknown) => setError(failureText(loadError, tr('Unable to load Bible settings.'))));
    }
  }, [token, isAdmin, show]);

  const title = tr('Bible settings');
  const subtitle = tr('The YouVersion key for the Khmer Bible');

  if (!isAdmin || !token) {
    return (
      <PageSection title={title} subtitle={subtitle}>
        <Alert severity="info">{tr('Only an administrator can change Bible settings.')}</Alert>
      </PageSection>
    );
  }

  async function saveKey(event: FormEvent) {
    event.preventDefault();
    const save = () => stepUp.protect('ADMIN_BIBLE_KEY', (code) => saveBibleAppKey(token!, appKey.trim(), code));
    if (await run(save, 'Unable to save the key.')) {
      setAppKey('');
      setDone(tr('the key'));
    }
  }

  function removeKey() {
    if (window.confirm(tr('Remove the saved app key?'))) {
      void run(() => stepUp.protect('ADMIN_BIBLE_KEY', (code) => removeBibleAppKey(token!, code)), 'Unable to remove the key.');
    }
  }

  async function saveVersion(event: FormEvent) {
    event.preventDefault();
    if (await run(() => updateBibleSettings(token!, Number(versionId)), 'Unable to save the version.')) {
      setDone(tr('the version'));
    }
  }

  async function setUse(on: boolean) {
    if (await run(() => updateBibleSettings(token!, settings!.khmerVersionId, on), 'Unable to save the switch.')) {
      setDone(tr('the switch'));
    }
  }

  const sources = {
    DATABASE: tr('Saved here'),
    ENVIRONMENT: tr('From the server setting YOUVERSION_APP_KEY'),
    NONE: tr('No key yet'),
  };
  const validVersion = /^[1-9]\d{0,5}$/.test(versionId);

  return (
    <PageSection title={title} subtitle={subtitle}>
      <Stack spacing={2} sx={{ maxWidth: 720 }}>
        {error && <Alert severity="error">{error}</Alert>}
        <SavedNote text={done} />
        {settings && (
          <>
            <Card component="section" aria-label={tr('YouVersion app key')}>
              <CardHeader
                title={tr('YouVersion app key')}
                subheader={tr('Stored encrypted on the server. It is never shown again, only its last four characters.')}
              />
              <CardContent>
                <Stack spacing={1.5}>
                  <SaveKind atOnce />
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Chip size="small" color={settings.keySource === 'NONE' ? 'default' : 'primary'} label={sources[settings.keySource]} />
                    {settings.keyLast4 && <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>…{settings.keyLast4}</Typography>}
                    {settings.keySource === 'DATABASE' && settings.keyUpdatedAt && (
                      <Typography variant="caption" color="text.secondary">
                        {tr('Saved {date}', { date: formatDate(new Date(settings.keyUpdatedAt)) })}
                        {settings.keyUpdatedBy ? ` · ${settings.keyUpdatedBy}` : ''}
                      </Typography>
                    )}
                  </Box>
                  {!settings.keyReadable && (
                    <Alert severity="warning">
                      {tr('The saved key can no longer be read, probably because the server\'s encryption key changed. Enter it again.')}
                    </Alert>
                  )}
                  <Box component="form" onSubmit={(event) => void saveKey(event)} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                    <TextField
                      size="small"
                      type="password"
                      autoComplete="off"
                      label={tr('New app key')}
                      value={appKey}
                      onChange={(event) => { setAppKey(event.target.value); setDone(''); }}
                      sx={{ flex: '1 1 220px', minWidth: 0 }}
                      slotProps={{ htmlInput: { maxLength: 300 } }}
                    />
                    <Button type="submit" variant="secondary" disabled={busy || appKey.trim().length < 20}>
                      {settings.keySource === 'DATABASE' ? tr('Replace key') : tr('Save key')}
                    </Button>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button variant="secondary" disabled={busy || settings.keySource === 'NONE'} onClick={() => void run(() => testBibleConnection(token), 'Unable to test the connection.')}>
                      {busy ? tr('Checking…') : tr('Test connection')}
                    </Button>
                    {settings.keySource === 'DATABASE' && (
                      <Button variant="secondary" disabled={busy} onClick={removeKey}>{tr('Remove key')}</Button>
                    )}
                  </Box>
                  {settings.lastTestAt && (
                    <Alert severity={settings.lastTestOk ? 'success' : 'error'}>
                      {tr(settings.lastTestMessage ?? '')}
                      {` · ${formatDate(new Date(settings.lastTestAt))}`}
                    </Alert>
                  )}
                </Stack>
              </CardContent>
            </Card>
            <Card component="section" aria-label={tr('Daily Log')}>
              <CardContent>
                <Stack spacing={1}>
                  <FormControlLabel
                    control={<Switch checked={settings.useForKhmer} disabled={busy || (!settings.useForKhmer && !settings.lastTestOk)}
                      onChange={(event) => void setUse(event.target.checked)} />}
                    label={tr('Use YouVersion for Khmer')}
                  />
                  <Typography variant="body2" color="text.secondary">
                    {tr('The Daily Log then shows this version under ខ្មែរ. Test the connection first.')}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
            <Card component="section" aria-label={tr('Khmer version')}>
              <CardHeader title={tr('Khmer version')} subheader={tr('The number YouVersion gives the Bible version. 85 is the 2005 Khmer version.')} />
              <CardContent>
                <Box component="form" onSubmit={(event) => void saveVersion(event)} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                  <TextField
                    size="small"
                    label={tr('Version ID')}
                    value={versionId}
                    onChange={(event) => { setVersionId(event.target.value.trim()); setDone(''); }}
                    slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
                  />
                  <Button type="submit" variant="secondary" disabled={busy || !validVersion || versionId === String(settings.khmerVersionId)}>
                    {tr('Save version')}
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </>
        )}
      </Stack>
      {stepUp.dialog}
    </PageSection>
  );
}
