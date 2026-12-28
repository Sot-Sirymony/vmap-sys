import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';

/** V119 (FR-119-12, BR-119-1): under the heading of a group of settings, whether a choice is live at once or waits for Save. */
export function SaveKind({ atOnce = false }: Readonly<{ atOnce?: boolean }>) {
  return (
    <Typography variant="body2" sx={{ fontWeight: 600 }}>
      {atOnce ? tr('Saves at once') : tr('Waits for Save')}
    </Typography>
  );
}

/** V119 (FR-119-12): what has just been saved, read out by a screen reader. */
export function SavedNote({ text }: Readonly<{ text: string }>) {
  return text ? <Alert severity="success" role="status">{tr('Saved: {what}', { what: text })}</Alert> : null;
}
