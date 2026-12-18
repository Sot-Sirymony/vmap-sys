import { useState, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Button } from '../common/Button';
import { tr } from '../../i18n/translate';

/** FR-71-05: the counts that make up the Needs you sentence, most urgent first. */
export function needsYouParts({ stuck, waiting, notices }: { stuck: number; waiting: number; notices: number }): string[] {
  const parts: string[] = [];
  if (stuck > 0) parts.push(tr(stuck === 1 ? '1 is stuck' : '{count} are stuck', { count: stuck }));
  if (waiting > 0) parts.push(tr(waiting === 1 ? '1 is waiting on others' : '{count} are waiting on others', { count: waiting }));
  if (notices > 0) parts.push(tr(notices === 1 ? '1 notice' : '{count} notices', { count: notices }));
  return parts;
}

/**
 * V71 (FR-71-05, D-71-3): one notice line for everything that needs the user
 * apart from the next step. "Review them" opens the full list below it (the
 * notices, Stuck and Waiting on others). Hidden when nothing needs the user.
 */
export function NeedsYouLine({ stuck, waiting, notices, children }: Readonly<{
  stuck: number; waiting: number; notices: number;
  /** The full list: the notices, Stuck and Waiting on others. */
  children: ReactNode;
}>) {
  const [open, setOpen] = useState(false);
  const parts = needsYouParts({ stuck, waiting, notices });
  if (parts.length === 0) return null;
  return (
    <Box>
      <Box role="status" data-testid="needs-you"
        sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', px: 2, py: 1, borderRadius: 'var(--style-radius-control)',
          bgcolor: 'color-mix(in srgb, #E8B04A 22%, var(--card, #fff))' }}>
        <Typography variant="body2" sx={{ flex: '1 1 16rem' }}>
          <Box component="strong" sx={{ fontWeight: 700 }}>{tr('Needs you:')}</Box> {parts.join(' · ')}
        </Typography>
        <Button variant="text" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="needs-you-list">
          {open ? tr('Hide') : tr('Review them')}
        </Button>
      </Box>
      {open && <Box id="needs-you-list" sx={{ mt: 1 }}>{children}</Box>}
    </Box>
  );
}
