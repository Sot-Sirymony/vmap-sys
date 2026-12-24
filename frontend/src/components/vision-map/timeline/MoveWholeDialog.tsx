import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { Button } from '../../common/Button';
import { FormError } from '../../common/FormError';
import { useDialogAction } from '../../../hooks/useDialogAction';
import { useI18n } from '../../../i18n/I18nContext';
import type { TimelineRow } from '../../../utils/timeline';

/** A step or goal dragged whole, with how many records sit under it. */
export type MoveWhole = { row: TimelineRow; days: number; steps: number; tasks: number };

type MoveWholeDialogProps = Readonly<{ move: MoveWhole; onClose: () => void; onMove: (withChildren: boolean) => Promise<unknown> }>;

/**
 * FR-49-10 (Q-49-3): moving a step or goal asks whether what is under it moves
 * too. V94: it waits for the answer, and a refused move is said here.
 */
export function MoveWholeDialog({ move, onClose, onMove }: MoveWholeDialogProps) {
  const { t } = useI18n();
  const { row, steps, tasks } = move;
  const days = Math.abs(move.days);
  const later = move.days > 0;
  const action = useDialogAction({ keepsText: false });
  const close = () => {
    action.close();
    onClose();
  };
  const send = async (withChildren: boolean) => {
    if (await action.run(() => onMove(withChildren), t('That date could not be saved.'))) {
      onClose();
    }
  };
  let question: string;
  if (row.kind === 'step') {
    question = later
      ? t('Move {title} and its {count} task(s) {days} day(s) later?', { title: row.title, count: tasks, days })
      : t('Move {title} and its {count} task(s) {days} day(s) earlier?', { title: row.title, count: tasks, days });
  } else {
    question = later
      ? t('Move {title} and its {steps} step(s) and {tasks} task(s) {days} day(s) later?', { title: row.title, steps, tasks, days })
      : t('Move {title} and its {steps} step(s) and {tasks} task(s) {days} day(s) earlier?', { title: row.title, steps, tasks, days });
  }
  return (
    <Dialog open onClose={action.locked ? undefined : close} aria-labelledby="vm-move-whole-title" aria-describedby="vm-move-whole-text">
      <DialogTitle id="vm-move-whole-title">{t('Move {title}', { title: row.title })}</DialogTitle>
      <DialogContent>
        <Typography id="vm-move-whole-text">{question}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {t('Every date is checked like a form save. If one cannot move, nothing moves.')}
        </Typography>
      </DialogContent>
      <div className="dialog-error"><FormError failure={action.failure} slow={action.slow} /></div>
      <DialogActions>
        <Button variant="secondary" disabled={action.locked} onClick={close}>{t('Cancel')}</Button>
        <Button variant="secondary" disabled={action.running} onClick={() => void send(false)}>{t('Move only {title}', { title: row.title })}</Button>
        <Button disabled={action.running} onClick={() => void send(true)}>{t('Move all')}</Button>
      </DialogActions>
    </Dialog>
  );
}
