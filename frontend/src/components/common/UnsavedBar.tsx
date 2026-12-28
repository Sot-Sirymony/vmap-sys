import { useEffect, useRef } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import { Button } from './Button';

type Props = {
  /** How many settings differ from what is saved. */
  count: number;
  saveLabel: string;
  onSave: () => void;
  onDiscard: () => void;
  busy?: boolean;
  /** Something typed cannot be saved as it is. */
  invalid?: boolean;
  /** Why the last save failed; it stands beside the button (FR-119-18). */
  error?: string;
  /** The last save worked and nothing was changed since (FR-119-11). */
  saved?: boolean;
};

/** V119 (FR-119-15, FR-119-17): one bar for the unsaved changes of a settings page, always in view. */
export function UnsavedBar({ count, saveLabel, onSave, onDiscard, busy = false, invalid = false, error, saved = false }: Readonly<Props>) {
  const bar = useRef<HTMLDivElement>(null);
  const showSaved = saved && count === 0;
  // The Save button is gone, so the focus stays in the bar instead of jumping to the top of the page (NFR-119-04).
  useEffect(() => {
    if (showSaved) bar.current?.focus();
  }, [showSaved]);

  if (count === 0 && !showSaved) return null;
  return (
    <>
      {/* Room for the bar, so that it never covers the end of the page. */}
      <Box aria-hidden="true" sx={{ height: 96 }} />
      <Paper
        ref={bar}
        tabIndex={-1}
        elevation={6}
        role="region"
        aria-label={showSaved ? tr('Changes saved') : tr('Unsaved changes')}
        sx={{ position: 'fixed', bottom: 'calc(var(--bottom-nav-height, 0px) + 16px)', left: 16, right: 16, zIndex: (theme) => theme.zIndex.appBar,
          p: 1.5, '&:focus': { outline: 'none' }, '& .MuiButton-root': { minHeight: 44 } }}
      >
        {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
        {showSaved ? <Alert severity="success" role="status">{tr('Saved.')}</Alert> : (
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Typography role="status">{tr('{count} unsaved change(s)', { count })}</Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="secondary" onClick={onDiscard} disabled={busy}>{tr('Discard')}</Button>
              <Button onClick={onSave} disabled={busy || invalid}>{busy ? tr('Saving…') : saveLabel}</Button>
            </Stack>
          </Stack>
        )}
      </Paper>
    </>
  );
}
