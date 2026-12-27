import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import { Button } from './Button';
import { FormError } from './FormError';
import { StillSaving } from './StillSaving';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';

type ConfirmDialogProps = {
  title: string;
  message: string;
  confirmLabel: string;
  /**
   * V94 (FR-94-24, FR-94-25): return the promise of a server call. The dialog
   * then waits, closes itself (`onClose`) when the call worked, and shows the
   * reason and stays open when it was refused. A handler that returns nothing
   * closes the dialog itself, as before.
   */
  onConfirm: () => void | Promise<unknown>;
  onClose: () => void;
  /** Style the confirm button as a destructive (red) action. */
  danger?: boolean;
  /** The label of the button that closes without acting; "Cancel" when left out. */
  cancelLabel?: string;
  /** V94: the confirm button while the action runs, such as "Archiving...". */
  busyLabel?: string;
  /** V94 (FR-94-28): the confirm button after a failure; the same label when left out. */
  retryLabel?: string;
  /** V113 (FR-113-26): for a question asked from the assistant's panel, which stands above dialogs. */
  above?: boolean;
};

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose, danger = false, cancelLabel, busyLabel, retryLabel, above = false }: ConfirmDialogProps) {
  const action = useDialogAction({ keepsText: false });
  const { running, locked, slow, failure } = action;

  async function confirm() {
    let waits = false;
    const done = await action.run(() => {
      const answer = onConfirm();
      waits = answer instanceof Promise;
      return answer;
    }, tr('This could not be done. Try again.'));
    if (done && waits) {
      onClose();
    }
  }

  function close() {
    action.close();
    onClose();
  }

  // V118 (FR-118-15): without an answer in time, the button says what a second press does.
  const again = retryLabel ?? (failure?.slow ? tr('Try again') : confirmLabel);
  const readyLabel = failure ? again : confirmLabel;
  return (
    <Dialog open onClose={locked ? undefined : close} maxWidth="xs" fullWidth sx={above ? { zIndex: (theme) => theme.zIndex.modal + 3 } : undefined}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{message}</DialogContentText>
      </DialogContent>
      <div className="dialog-error"><FormError failure={failure} slow={slow} /></div>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <StillSaving running={running} />
        <Button type="button" variant={danger ? 'danger' : 'primary'} busy={running} onClick={() => void confirm()}>
          {running ? busyLabel ?? tr('Working...') : readyLabel}
        </Button>
        <Button type="button" variant="secondary" disabled={locked} onClick={close}>{cancelLabel ?? tr('Cancel')}</Button>
      </DialogActions>
    </Dialog>
  );
}
