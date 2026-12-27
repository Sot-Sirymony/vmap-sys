import { useEffect, useMemo, useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useChangeZone, usePersonZone } from '../../hooks/usePersonZone';
import { tr } from '../../i18n/translate';
import { browserZone } from '../../utils/localDate';
import { allZones, zoneCity, zoneTime } from '../../utils/timeZones';

/** "Phnom Penh (Asia)": the city first, because that is what people look for. */
function zoneLabel(zone: string): string {
  const region = zone.split('/')[0];
  return region === zone ? zone : `${zoneCity(zone)} (${region})`;
}

/** V111 (FR-111-04): the zone of the person's days and reminders, with its present time and a list with search. */
export function TimeZonePicker({ token }: Readonly<{ token: string | null }>) {
  const saved = usePersonZone();
  const change = useChangeZone(token);
  const zone = saved ?? browserZone();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // After a refused change the field starts again, so it names the zone that is still in use.
  const [refused, setRefused] = useState(0);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const zones = useMemo(() => allZones(zone, browserZone()), [zone]);

  const choose = (next: string | null) => {
    if (!next || next === saved) return;
    setSaving(true);
    setError('');
    change(next)
      .catch((failure: unknown) => {
        setError(failure instanceof Error ? tr(failure.message) : tr('Unable to save this.'));
        setRefused((count) => count + 1);
      })
      .finally(() => setSaving(false));
  };

  return (
    <Box sx={{ maxWidth: 420 }}>
      <Autocomplete
        key={refused}
        disableClearable
        size="small"
        options={zones}
        value={zone || undefined}
        disabled={saving}
        getOptionLabel={zoneLabel}
        // A press target of 44 px on a phone, with the room for it.
        slotProps={{ popupIndicator: { sx: { width: { xs: 44, sm: 28 }, height: { xs: 44, sm: 28 } } } }}
        sx={{ '&.MuiAutocomplete-root .MuiOutlinedInput-root': { pr: { xs: '52px', sm: '39px' } } }}
        noOptionsText={tr('No place found.')}
        onChange={(_event, next) => choose(next)}
        renderInput={(params) => (
          <TextField {...params} label={tr('Time zone')} error={Boolean(error)}
            helperText={error || tr('It is {time} there now. Your days and reminders follow this time.', { time: zoneTime(zone, now) })} />
        )}
        renderOption={({ key, ...props }, option) => (
          <Box component="li" key={key} {...props} sx={{ minHeight: 44, gap: 1 }}>
            <span style={{ flex: 1 }}>{zoneLabel(option)}</span>
            <Typography component="span" variant="body2" color="text.secondary">{zoneTime(option, now)}</Typography>
          </Box>
        )}
      />
    </Box>
  );
}
