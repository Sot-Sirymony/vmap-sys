import { useState } from 'react';
import Alert from '@mui/material/Alert';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { saveTodayPreferences } from '../../api/dailyPlanApi';
import { tr } from '../../i18n/translate';
import type { TodayBlock, TodayPreferences } from '../../types/vision';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { startOnTodayKey } from './todayModel';

/** FR-55-12: the blocks a user can hide, in page order. */
const BLOCKS: { block: TodayBlock; label: string }[] = [
  { block: 'WHY', label: 'Why line on focus items' },
  // V71 (FR-71-03): hidden with the wisdom features too, whatever this says.
  { block: 'DAILY_LOG', label: 'Daily Log' },
  { block: 'ALSO_TODAY', label: 'Also today' },
  { block: 'CHECK_IN', label: 'Check-in' },
  { block: 'HABITS', label: 'Habits' },
  { block: 'WEEK', label: 'This week' },
];

/** FR-55-13: remembered on this device so / can open Today before the server answers. */
export function rememberStartOnToday(userId: number | null | undefined, on: boolean) {
  try {
    window.localStorage.setItem(startOnTodayKey(userId), on ? '1' : '0');
  } catch {
    // Private mode: the server's answer is used.
  }
}

/**
 * V55 (FR-55-12, FR-55-13): Customise Today. Switches for the blocks and for
 * Start on Today, saved on the server so they follow the user to every
 * device. A hidden block keeps its data; a hidden habit keeps its history.
 */
export function CustomiseTodayDialog({ token, userId, preferences, onSaved, onClose }: Readonly<{
  token: string;
  userId?: number;
  preferences: TodayPreferences;
  onSaved: (preferences: TodayPreferences) => void;
  onClose: () => void;
}>) {
  const [hidden, setHidden] = useState<TodayBlock[]>(preferences.hiddenBlocks);
  const [startOnToday, setStartOnToday] = useState(preferences.startOnToday);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = () => {
    setSaving(true);
    setError('');
    saveTodayPreferences(token, { hiddenBlocks: hidden, startOnToday })
      .then((saved) => {
        rememberStartOnToday(userId, saved.startOnToday);
        onSaved(saved);
      })
      .catch((saveError: unknown) => setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.')))
      .finally(() => setSaving(false));
  };

  return (
    <Modal title={tr('Customise Today')} onClose={onClose}>
      <Stack spacing={1} sx={{ pt: 1 }}>
        <Typography variant="body2" color="text.secondary">{tr('Show these on Today. Hidden blocks keep their data.')}</Typography>
        {BLOCKS.map(({ block, label }) => (
          <FormControlLabel key={block} label={tr(label)} control={(
            <Switch checked={!hidden.includes(block)}
              onChange={(event) => setHidden((current) => (event.target.checked
                ? current.filter((value) => value !== block)
                : [...current, block]))} />
          )} />
        ))}
        <FormControlLabel label={tr('Start on Today: open Today first after sign-in')} control={(
          <Switch checked={startOnToday} onChange={(event) => setStartOnToday(event.target.checked)} />
        )} />
        {error && <Alert severity="error">{error}</Alert>}
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
          <Button disabled={saving} onClick={save}>{tr('Save')}</Button>
        </Stack>
      </Stack>
    </Modal>
  );
}
