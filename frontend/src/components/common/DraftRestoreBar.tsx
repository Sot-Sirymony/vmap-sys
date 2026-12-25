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
export function DraftRestoreBar({ onRestore, onDiscard }: Readonly<{ onRestore: () => void; onDiscard: () => void }>) {
  const bar = useRef<HTMLDivElement>(null);

  function decide(action: () => void) {
    const dialog = bar.current?.closest<HTMLElement>('[role="dialog"]');
    action();
    setTimeout(() => focusFirstField(dialog), 80);
  }

  return (
    <Alert ref={bar} severity="info" role="status" data-testid="draft-restore"
      action={(
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          <Button variant="text" onClick={() => decide(onRestore)}>{tr('Restore what you typed')}</Button>
          <Button variant="text" onClick={() => decide(onDiscard)}>{tr('Discard')}</Button>
        </Box>
      )}>
      {tr('You have text here that was not saved.')}
    </Alert>
  );
}
