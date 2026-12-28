import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import { Button } from './Button';
import { mayBeSaved } from '../../api/noAnswer';
import { useStillSaving } from '../../utils/slowSaves';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/**
 * V71 (FR-71-21): a save's result, shown next to what was changed: Saving…,
 * then Saved (fades), or Not saved with Try again. Never only a toast.
 * V118: after five seconds Saving… becomes Still saving…. The
 * fade is skipped when the user prefers reduced motion (FR-71-23).
 */
export function SaveState({ status, onRetry, message, label }: Readonly<{
  status: SaveStatus;
  onRetry?: () => void;
  /** Why it was not saved, when known. */
  message?: string;
  /** What was saved, for screen readers ("Reflection"). */
  label?: string;
}>) {
  const slow = useStillSaving(status === 'saving');
  if (status === 'idle') return null;
  const prefix = label ? `${label}: ` : '';
  return (
    <Box role={status === 'error' ? 'alert' : 'status'} data-testid="save-state" data-status={status}
      sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', minHeight: 24 }}>
      {status === 'saving' && <Typography variant="caption" color="text.secondary">{prefix}{slow ? tr('Still saving…') : tr('Saving…')}</Typography>}
      {status === 'saved' && (
        <Typography variant="caption" color="text.primary"
          sx={{
            animation: 'vms-save-fade 2.5s ease-in forwards',
            '@keyframes vms-save-fade': { '0%, 70%': { opacity: 1 }, /* Still readable (WCAG 1.4.3). */ '100%': { opacity: 0.7 } },
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}>
          {prefix}{tr('Saved')}
        </Typography>
      )}
      {status === 'error' && (
        <>
          <Typography variant="caption" color="error.main">
            {prefix}{mayBeSaved(message) ? message : `${tr('Not saved.')}${message ? ` ${message}` : ''}`}
          </Typography>
          {onRetry && <Button variant="text" onClick={onRetry}>{tr('Try again')}</Button>}
        </>
      )}
    </Box>
  );
}
