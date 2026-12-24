import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import type { DialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Select } from '../common/Select';

type MoveToSeriesDialogProps = Readonly<{
  choices: { seriesId: number; label: string }[];
  /** The chosen series, "NEW" for one of its own, or empty. */
  value: string;
  onChange: (value: string) => void;
  action: DialogAction;
  onMove: () => void;
  onClose: () => void;
}>;

/** R-01, Q-51-2: grouping never changes the report itself. V94: it stays open, with the reason, when the move is refused. */
export function MoveToSeriesDialog({ choices, value, onChange, action, onMove, onClose }: MoveToSeriesDialogProps) {
  return (
    <Dialog open onClose={action.locked ? undefined : onClose} aria-labelledby="move-title" maxWidth="xs" fullWidth>
      <DialogTitle id="move-title">{tr('Move to series')}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 1.5 }}>
        <Typography variant="body2">{tr('Reports on the same scope are grouped into a series. Moving changes only the grouping, never the report.')}</Typography>
        <label>
          {tr('Series')}
          <Select value={value} onChange={(event) => onChange(event.target.value)}>
            <option value="">{tr('Choose a series')}</option>
            {choices.map((choice) => <option key={choice.seriesId} value={choice.seriesId}>{choice.label}</option>)}
            <option value="NEW">{tr('A new series of its own')}</option>
          </Select>
        </label>
      </DialogContent>
      <div className="dialog-error"><FormError failure={action.failure} slow={action.slow} /></div>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onMove} disabled={action.running || !value}>{action.running ? tr('Moving...') : tr('Move')}</Button>
        <Button variant="secondary" disabled={action.locked} onClick={onClose}>{tr('Cancel')}</Button>
      </DialogActions>
    </Dialog>
  );
}
