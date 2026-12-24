import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { tr } from '../../i18n/translate';
import type { DialogAction } from '../../hooks/useDialogAction';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { ICON_SIZE } from '../../design/sizes';

/** V51 FR-51-13: what the finalise check looks at. comparison is null when the series has no final report to compare with. */
export type FinaliseChecks = { words: boolean; comparison: boolean | null; previewed: boolean };

function Check({ met, text, action, onAction }: Readonly<{ met: boolean; text: string; action: string; onAction: () => void }>) {
  const Icon = met ? CircleCheck : TriangleAlert;
  return (
    <Box component="li" sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', py: 0.75 }}>
      <Icon size={ICON_SIZE.nav} aria-hidden="true" color={met ? 'var(--st-done)' : 'var(--st-blocked-fg)'} style={{ flexShrink: 0, marginTop: 2 }} />
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2">
          <span className="sr-only">{met ? tr('Done:') : tr('Warning:')} </span>
          {text}
        </Typography>
      </Box>
      {!met && <Button variant="text" onClick={onAction}>{action}</Button>}
    </Box>
  );
}

/**
 * V51 FR-51-13, R-04: before the figures are fixed, a short check: is the
 * commentary written (or "Nothing needed" ticked), is the report compared
 * with a final report when the series has one, and was it previewed as the
 * reader sees it. Unmet checks are warnings only: Finalise anyway freezes the
 * report exactly as Finalise does.
 */
export function FinaliseCheckDialog({ checks, fixedOn, sendAfter, action, onFinalise, onClose, onWrite, onCompare, onPreview }: Readonly<{
  checks: FinaliseChecks;
  /** The date the figures are fixed on, already formatted. */
  fixedOn: string;
  /** A file downloads once the report is final (V50 AC-50-05). */
  sendAfter: boolean;
  /** V94: the finalising request, and the reason it was refused. */
  action: DialogAction;
  onFinalise: () => void;
  onClose: () => void;
  onWrite: () => void;
  onCompare: () => void;
  onPreview: () => void;
}>) {
  const allMet = checks.words && checks.comparison !== false && checks.previewed;
  return (
    <Dialog open onClose={action.locked ? undefined : onClose} aria-labelledby="finalise-check-title" maxWidth="sm" fullWidth>
      <DialogTitle id="finalise-check-title">{tr('Finalise and fix the figures?')}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 1.5 }}>
        <Typography variant="body2">
          {sendAfter ? `${tr('Finalise first, then the file downloads.')} ` : ''}
          {tr('The figures will be fixed on {date}. You can still archive it or make a new report from it.', { date: fixedOn })}
        </Typography>
        <Box component="ul" aria-label={tr('Before you finalise')} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          <Check met={checks.words} text={checks.words ? tr('Your commentary is written.') : tr('Your commentary is empty.')}
            action={tr('Write it')} onAction={onWrite} />
          {checks.comparison !== null && (
            <Check met={checks.comparison} text={checks.comparison ? tr('Compared with your last final report.')
              : tr('Not compared with your last final report, so What changed stays empty.')}
              action={tr('Choose a comparison')} onAction={onCompare} />
          )}
          <Check met={checks.previewed} text={checks.previewed ? tr('You previewed it as your reader will see it.')
            : tr('You have not previewed it as your reader will see it.')} action={tr('Preview as reader')} onAction={onPreview} />
        </Box>
        {!allMet && <Typography variant="caption" color="text.secondary">{tr('These are reminders only. You can finalise anyway.')}</Typography>}
      </DialogContent>
      <div className="dialog-error"><FormError failure={action.failure} slow={action.slow} /></div>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button disabled={action.running} onClick={onFinalise}>{action.running ? tr('Working...') : allMet ? tr('Finalise and fix the figures') : tr('Finalise anyway')}</Button>
        <Button variant="secondary" disabled={action.locked} onClick={onClose}>{tr('Cancel')}</Button>
      </DialogActions>
    </Dialog>
  );
}
