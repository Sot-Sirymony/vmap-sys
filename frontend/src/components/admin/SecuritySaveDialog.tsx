import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useLeaveQuestion } from '../../hooks/useUnsavedChangesPrompt';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { isStepUpCancelled } from '../step-up/useStepUp';
import { failureText } from '../../utils/formErrors';

/** One section of the page with its own call, its own checks and its own code. */
export type SecurityPart = {
  title: string;
  changes: string[];
  /** The log keeps a reason for this part. */
  needsReason: boolean;
  save: (reason: string) => Promise<void>;
};

type Outcome = { saved: true } | { saved: false; reason: string };

const MIN_REASON = 10;

/**
 * V119 (FR-119-14, FR-119-15): the one save window of Security access. It lists the changes by section and saves the parts
 * one after the other. A refused part does not stop the next one, and the window then says which part is saved and which not.
 */
export function SecuritySaveDialog({ parts: given, onClose, onAllSaved }: Readonly<{
  parts: SecurityPart[]; onClose: () => void; onAllSaved: () => void;
}>) {
  // As they were when the window opened: a saved part would otherwise vanish from the list.
  const [parts] = useState(given);
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const { ask, question } = useLeaveQuestion();
  const open = parts.filter((part) => !outcomes[part.title]?.saved);
  const needsReason = open.some((part) => part.needsReason);
  const short = needsReason && reason.trim().length < MIN_REASON;

  const submit = async () => {
    setBusy(true);
    const next = { ...outcomes };
    for (const part of open) {
      delete next[part.title];
      try {
        await part.save(reason.trim());
        next[part.title] = { saved: true };
      } catch (caught) {
        // The person closed "Verify it's you": nothing more is sent.
        if (isStepUpCancelled(caught)) break;
        next[part.title] = { saved: false, reason: failureText(caught, tr('Something went wrong. Try again.')) };
      }
    }
    setOutcomes(next);
    setBusy(false);
    if (parts.every((part) => next[part.title]?.saved)) onAllSaved();
  };

  const close = () => {
    if (!busy) ask(needsReason && reason.trim() ? tr('The reason you typed is not saved.') : null, onClose);
  };

  return (
    <Dialog open onClose={close} maxWidth="sm" fullWidth aria-labelledby="security-save-title">
      <DialogTitle id="security-save-title">{tr('Save these changes?')}</DialogTitle>
      <DialogContent>
        {parts.map((part) => {
          const outcome = outcomes[part.title];
          return (
            <Box key={part.title} component="section" aria-label={part.title} sx={{ mb: 2 }}>
              <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>{part.title}</Typography>
              <Box component="ul" sx={{ my: 0.5, pl: 3 }}>
                {part.changes.map((line) => <li key={line}><Typography variant="body2">{line}</Typography></li>)}
              </Box>
              {outcome?.saved === true && <Alert severity="success" role="status">{tr('Saved.')}</Alert>}
              {outcome?.saved === false && (
                <>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Not saved')}</Typography>
                  <ErrorMessage message={outcome.reason} />
                </>
              )}
            </Box>
          );
        })}
        {needsReason && (
          <TextField
            label={tr('Reason')}
            helperText={tr('At least {count} characters. Kept in the security log.', { count: MIN_REASON })}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            fullWidth
            multiline
            minRows={2}
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, '& .MuiButton-root': { minHeight: 44 } }}>
        <Button onClick={() => void submit()} disabled={short || busy}>{busy ? tr('Saving...') : tr('Confirm and save')}</Button>
        <Button variant="secondary" onClick={close} disabled={busy}>{tr('Cancel')}</Button>
      </DialogActions>
      {question}
    </Dialog>
  );
}
