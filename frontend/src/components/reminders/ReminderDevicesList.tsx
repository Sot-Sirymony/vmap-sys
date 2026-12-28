import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReminderDevices } from '../../api/reminderDeviceApi';
import { formatDate } from '../../i18n/formatDate';
import { useI18n } from '../../i18n/I18nContext';
import { deviceState, removeDevice, thisDeviceId, turnOnThisDevice } from '../../utils/deviceNotifications';
import { failureText } from '../../utils/formErrors';
import { Button } from '../common/Button';

type ReminderDevicesListProps = {
  token: string;
  userId: number;
  devices: ReminderDevices;
  onChange: (devices: ReminderDevices) => void;
};

/** V87 (FR-87-17 to FR-87-19): Notifications on this device, and the list of devices. */
export function ReminderDevicesList({ token, userId, devices, onChange }: ReminderDevicesListProps) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [refused, setRefused] = useState(false);
  const state = deviceState(devices.devices);
  const stopped = devices.devices.find((device) => device.stoppedAt && device.id === thisDeviceId());
  const turnOn = () => void run(() => turnOnThisDevice(token, userId, devices.publicKey), t('Unable to turn on notifications.'));

  async function run(action: () => Promise<ReminderDevices | null>, failure: string) {
    setBusy(true);
    setError('');
    setRefused(false);
    try {
      const next = await action();
      if (next) onChange(next);
      else setRefused(true);
    } catch (problem) {
      setError(failureText(problem, failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="body2">{t('Notifications on this device')}</Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {state === 'on' && <Typography variant="body2" color="text.secondary">{t('On. Reminders show on this device.')}</Typography>}
      {state === 'off' && !stopped && (
        <Box>
          <Button variant="secondary" disabled={busy} onClick={turnOn}>
            {t('Turn on notifications')}
          </Button>
        </Box>
      )}
      {refused && state === 'off' && (
        <Typography role="status" variant="body2">{t('Your browser did not allow notifications, so they stay off.')}</Typography>
      )}
      {state === 'blocked' && (
        <Typography role="status" variant="body2">
          {t('Your browser blocks notifications from this site. Allow them in the site settings next to the address, then load this page again.')}
        </Typography>
      )}
      {state === 'unsupported' && (
        <Typography variant="body2">{t('This browser cannot show notifications. Reminders can still go to your email.')}</Typography>
      )}
      {state === 'add-to-home' && (
        <Box>
          <Typography variant="body2">{t('On iPhone and iPad, add Vision Map to your Home Screen first:')}</Typography>
          <Box component="ol" sx={{ m: 0, pl: 3, typography: 'body2' }}>
            <li>{t('Press Share in the browser.')}</li>
            <li>{t('Choose Add to Home Screen.')}</li>
            <li>{t('Open Vision Map from the Home Screen and come back to this card.')}</li>
          </Box>
        </Box>
      )}
      {devices.devices.length > 0 && (
        <Box component="ul" aria-label={t('Your devices')} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {devices.devices.map((device) => (
            <Box component="li" key={device.id} sx={{ display: 'flex', gap: 1, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', minHeight: 44 }}>
              <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                {t(device.id === thisDeviceId() ? '{device}, added {date} (this device)' : '{device}, added {date}',
                  { device: device.label, date: formatDate(new Date(device.addedAt)) })}
                {device.stoppedAt && <Box component="span" sx={{ display: 'block', color: 'warning.dark' }}>{t('Stopped on {date}', { date: formatDate(new Date(device.stoppedAt)) })}</Box>}
              </Typography>
              {/* V118 (FR-118-20): only the browser itself can turn its notifications on again. */}
              {device === stopped && state === 'off' && <Button variant="secondary" disabled={busy} onClick={turnOn}>{t('Turn on again')}</Button>}
              <Button variant="text" disabled={busy} aria-label={t('Remove {name}', { name: device.label })}
                onClick={() => void run(() => removeDevice(token, device.id), t('Unable to remove the device.'))}>
                {t('Remove')}
              </Button>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
