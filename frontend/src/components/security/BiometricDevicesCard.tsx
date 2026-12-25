import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  addBiometricDevice,
  getBiometricDevices,
  removeBiometricDevice,
  renameBiometricDevice,
  startAddingBiometricDevice,
  type BiometricDevice,
  type BiometricDevices,
} from '../../api/biometricApi';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import { createPasskey, isPasskeyCancelled, passkeysSupported } from '../../utils/webauthn';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { Input } from '../common/Input';
import { isStepUpCancelled, useStepUp } from '../step-up/useStepUp';

/** FR-91-20: a suggested name for this device, from the browser. */
export function suggestedDeviceName(userAgent: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): string {
  if (/iPhone/i.test(userAgent)) return 'iPhone';
  if (/iPad/i.test(userAgent)) return 'iPad';
  if (/Android/i.test(userAgent)) return tr('Android phone');
  if (/Macintosh|Mac OS X/i.test(userAgent)) return 'Mac';
  if (/Windows/i.test(userAgent)) return tr('Windows computer');
  if (/Linux|CrOS/i.test(userAgent)) return tr('Computer');
  return tr('My device');
}

/**
 * V91 (FR-91-17 to FR-91-23): "Fingerprint or face sign-in" on the Security page.
 * Shown only to people who may use it, or who still have saved devices (then
 * they can only remove them). The device keeps the fingerprint or face; the
 * server keeps only a public key.
 */
export function BiometricDevicesCard({ token }: { token: string | null }) {
  const [data, setData] = useState<BiometricDevices | null>(null);
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const stepUp = useStepUp(token);
  const supported = passkeysSupported();

  const load = useCallback(() => {
    if (!token) return;
    getBiometricDevices(token)
      .then(setData)
      .catch(() => setData(null));
  }, [token]);

  useEffect(load, [load]);

  async function run(action: () => Promise<void>) {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await action();
    } catch (caught) {
      if (!isStepUpCancelled(caught) && !isPasskeyCancelled(caught)) {
        setError(caught instanceof Error ? tr(caught.message) : tr('Something went wrong. Please try again.'));
      }
    } finally {
      setBusy(false);
    }
  }

  if (!token || !data || (!data.allowed && data.devices.length === 0 && !notice)) return null;

  const full = data.devices.length >= data.maxDevices;

  function add() {
    return run(async () => {
      const options = await stepUp.protect('BIOMETRIC_SETTINGS', (code) => startAddingBiometricDevice(token!, code));
      const credential = await createPasskey(options);
      setData(await addBiometricDevice(token!, name.trim() || suggestedDeviceName(), credential));
      setAdding(false);
      setName('');
      setNotice(tr('Device added. Next time, choose "Sign in with fingerprint or face".'));
    });
  }

  function rename(device: BiometricDevice, newName: string) {
    return run(async () => {
      setData(await renameBiometricDevice(token!, device.id, newName.trim()));
      setEditing(null);
    });
  }

  function remove(device: BiometricDevice) {
    return run(async () => {
      setData(await stepUp.protect('BIOMETRIC_SETTINGS', (code) => removeBiometricDevice(token!, device.id, code)));
      setNotice(tr('Device removed. It can no longer sign in to your account.'));
    });
  }

  return (
    <Card sx={{ maxWidth: 520 }}>
      <CardHeader title={tr('Fingerprint or face sign-in')}
        subheader={tr('Sign in with the fingerprint, face or PIN you already use to unlock this device.')} />
      <CardContent>
        <Stack spacing={2}>
          {!data.allowed && (
            <Alert severity="info">
              {tr('Turned off by your administrator. You can still remove saved devices.')}
            </Alert>
          )}
          <Typography variant="body2" color="text.secondary">
            {tr('Your fingerprint or face never leaves your device. Vision Map keeps only a key that cannot be used to rebuild it.')}
          </Typography>

          {data.devices.length > 0 && (
            <Stack spacing={1} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }} aria-label={tr('Saved devices')}>
              {data.devices.map((device) => (
                <Stack key={device.id} component="li" spacing={0.5} sx={{ borderBottom: 1, borderColor: 'divider', pb: 1 }}>
                  {editing?.id === device.id ? (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Input aria-label={tr('Device name')} value={editing.name} maxLength={60}
                        onChange={(event) => setEditing({ id: device.id, name: event.target.value })} />
                      <Button disabled={busy || !editing.name.trim()} onClick={() => rename(device, editing.name)}>{tr('Save')}</Button>
                      <Button variant="secondary" onClick={() => setEditing(null)}>{tr('Cancel')}</Button>
                    </Stack>
                  ) : (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Typography sx={{ fontWeight: 600 }}>{device.name}</Typography>
                      {device.current && <Chip size="small" label={tr('This session')} />}
                      {device.backedUp && <Chip size="small" variant="outlined" label={tr('Saved in your cloud account')} />}
                    </Stack>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {tr('Added {date}', { date: formatDate(new Date(device.createdAt)) })}
                    {' · '}
                    {device.lastUsedAt ? tr('Last used {date}', { date: formatDate(new Date(device.lastUsedAt)) }) : tr('Not used yet')}
                  </Typography>
                  {editing?.id !== device.id && (
                    <Stack direction="row" spacing={1}>
                      <Button variant="secondary" disabled={busy} onClick={() => setEditing({ id: device.id, name: device.name })}>{tr('Rename')}</Button>
                      <Button variant="danger" disabled={busy} onClick={() => remove(device)}>{tr('Remove')}</Button>
                    </Stack>
                  )}
                </Stack>
              ))}
            </Stack>
          )}

          {data.allowed && !supported && (
            <Typography variant="body2">{tr('This device has no fingerprint or face sign-in.')}</Typography>
          )}
          {data.allowed && supported && full && (
            <Typography variant="body2">{tr('You can save up to 10 devices. Remove one first.')}</Typography>
          )}
          {data.allowed && supported && !full && !adding && (
            <Button variant="secondary" disabled={busy} onClick={() => { setName(suggestedDeviceName()); setAdding(true); }}>{tr('Add this device')}</Button>
          )}
          {data.allowed && supported && !full && adding && (
            <Stack spacing={1}>
              <label>
                {tr('Device name')}
                <Input aria-label={tr('Device name')} value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
              </label>
              <Alert severity="warning">
                {tr('Only add a device that you alone use. Anyone who can unlock it could sign in as you.')}
              </Alert>
              <Stack direction="row" spacing={1}>
                <Button disabled={busy || !name.trim()} onClick={add}>{busy ? tr('Waiting for your device...') : tr('Continue')}</Button>
                <Button variant="secondary" disabled={busy} onClick={() => setAdding(false)}>{tr('Cancel')}</Button>
              </Stack>
            </Stack>
          )}

          {error && <ErrorMessage message={error} />}
          {notice && <Alert severity="success">{notice}</Alert>}
        </Stack>
      </CardContent>
      {stepUp.dialog}
    </Card>
  );
}
