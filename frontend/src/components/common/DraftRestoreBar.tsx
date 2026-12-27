import { useRef } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { tr } from '../../i18n/translate';
import { Button } from './Button';
import { focusFirstField } from './focusFirstField';

/**
 * V71 (FR-71-18), V98 (FR-98-14): text from before a reload, or from a form closed without saving, offered back.
 * The bar goes away with the button pressed, so in a dialog the first field gets the focus.
 */
export function DraftRestoreBar({ onRestore, onDiscard, message = tr('You have text here that was not saved.'), action = tr('Restore what you typed') }: Readonly<{
  onRestore: () => void; onDiscard: () => void;
  /** V111 (FR-111-27): other words for what is not text, such as picks. */
  message?: string; action?: string;
}>) {
  const bar = useRef<HTMLDivElement>(null);

  function decide(action: () => void) {
    const dialog = bar.current?.closest<HTMLElement>('[role="dialog"]');
    action();
    setTimeout(() => focusFirstField(dialog));
  }

  return (
    <Alert ref={bar} severity="info" role="status" data-testid="draft-restore"
      action={(
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          <Button variant="text" onClick={() => decide(onRestore)}>{action}</Button>
          <Button variant="text" onClick={() => decide(onDiscard)}>{tr('Discard')}</Button>
        </Box>
      )}>
      {message}
    </Alert>
  );
}
