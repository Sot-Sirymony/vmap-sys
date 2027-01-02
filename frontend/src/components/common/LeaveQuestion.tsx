import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { tr } from '../../i18n/translate';
import { Button } from './Button';

/** V119 (FR-119-01, FR-119-05): the one question before something typed is lost. `message` never holds a key or a password. */
export function LeaveQuestion({ message, onStay, onLeave, onSave }: Readonly<{
  message: string;
  onStay: () => void;
  onLeave: () => void;
  /** BRD V146 (FR-146-06): for a page that can save by itself before it is left. */
  onSave?: () => void;
}>) {
  return (
    <Dialog open onClose={onStay} maxWidth="xs" fullWidth aria-labelledby="leave-question-title" aria-describedby="leave-question-text">
      <DialogTitle id="leave-question-title">{message}</DialogTitle>
      <DialogContent>
        <DialogContentText id="leave-question-text">{tr('If you leave now, what you changed is lost.')}</DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1, '& .MuiButton-root': { minHeight: 44, ml: 0 } }}>
        <Button autoFocus onClick={onStay}>{tr('Stay on this page')}</Button>
        <Button variant="secondary" onClick={onLeave}>{tr('Leave without saving')}</Button>
        {onSave && <Button variant="secondary" onClick={onSave}>{tr('Save and leave')}</Button>}
      </DialogActions>
    </Dialog>
  );
}
