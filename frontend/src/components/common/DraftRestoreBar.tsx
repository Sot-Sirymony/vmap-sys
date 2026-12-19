import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { tr } from '../../i18n/translate';
import { Button } from './Button';

/** V71 (FR-71-18): text from before a reload, offered back once. */
export function DraftRestoreBar({ onRestore, onDiscard }: Readonly<{ onRestore: () => void; onDiscard: () => void }>) {
  return (
    <Alert severity="info" role="status" data-testid="draft-restore"
      action={(
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          <Button variant="text" onClick={onRestore}>{tr('Restore what you typed')}</Button>
          <Button variant="text" onClick={onDiscard}>{tr('Discard')}</Button>
        </Box>
      )}>
      {tr('You have text here that was not saved.')}
    </Alert>
  );
}
