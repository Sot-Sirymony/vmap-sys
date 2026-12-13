import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Button } from '../common/Button';
import { tr } from '../../i18n/translate';

type Props = {
  row: 'RESOURCES' | 'PEOPLE';
  onSave: (note: string) => Promise<void>;
  onClose: () => void;
};

/**
 * V54 (FR-54-09, Q-54-3): an honest "this plan needs nothing more here, for
 * now", with an optional note. It is dated and shown on the row, and Change
 * takes it back.
 */
export function NothingNeededDialog({ row, onSave, onClose }: Props) {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const title = row === 'RESOURCES' ? tr('No extra resources needed for now?') : tr('No extra people needed for now?');

  async function save() {
    setSaving(true);
    setError('');
    try {
      await onSave(note);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : tr('Unable to save this choice.'));
      setSaving(false);
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="nothing-needed-title">
      <DialogTitle id="nothing-needed-title">{title}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {row === 'RESOURCES'
            ? tr('The row counts as done. If something turns out to be missing, record it and this choice goes away.')
            : tr('The row counts as done. If you link a partner later, this choice goes away.')}
        </Typography>
        <TextField label={tr('Note (optional)')} value={note} onChange={(event) => setNote(event.target.value)}
          fullWidth multiline minRows={2} slotProps={{ htmlInput: { maxLength: 500 } }} />
        {error && <Typography role="alert" variant="body2" color="error" sx={{ mt: 1 }}>{error}</Typography>}
      </DialogContent>
      <DialogActions>
        <Button variant="text" onClick={onClose}>{tr('Cancel')}</Button>
        <Button onClick={() => void save()} disabled={saving}>{tr('Nothing needed for now')}</Button>
      </DialogActions>
    </Dialog>
  );
}
