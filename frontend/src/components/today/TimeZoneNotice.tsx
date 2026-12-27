import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { useChangeZone, usePersonZone } from '../../hooks/usePersonZone';
import { tr } from '../../i18n/translate';
import { browserZone } from '../../utils/localDate';
import { keepZone, keptZones, sameTime, zoneCity } from '../../utils/timeZones';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';

/**
 * V111 (FR-111-03): on a trip the device shows another time than the saved
 * zone. One line says so; only a press changes the person's days. Keep is
 * remembered for that zone on this device.
 */
export function TimeZoneNotice({ token, userId }: Readonly<{ token: string; userId: number }>) {
  const saved = usePersonZone();
  const change = useChangeZone(token);
  const [kept, setKept] = useState(() => keptZones(userId));
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState('');
  const device = browserZone();
  if (!saved || !device || kept.includes(device) || sameTime(saved, device)) return null;

  const use = () => {
    setSaving(true);
    setFailure('');
    change(device)
      .catch((error: unknown) => setFailure(error instanceof Error ? tr(error.message) : tr('Unable to save this.')))
      .finally(() => setSaving(false));
  };
  return (
    <Alert severity="info" role="status" data-testid="time-zone-notice">
      {tr('Your device is on {device} time. Your days follow {saved}.', { device: zoneCity(device), saved: zoneCity(saved) })}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
        <Button variant="secondary" disabled={saving} onClick={use}>{tr('Use {city} time', { city: zoneCity(device) })}</Button>
        <Button variant="text" disabled={saving} onClick={() => {
          keepZone(userId, device);
          setKept([...kept, device]);
        }}>{tr('Keep')}</Button>
      </Box>
      <FormError failure={failure} />
    </Alert>
  );
}
