import { useEffect, useState } from 'react';
import LinearProgress from '@mui/material/LinearProgress';
import { tr } from '../../i18n/translate';

/** V120 (D-120-2): the line shows only when reading again takes longer than this. */
export const REFRESH_LINE_AFTER = 1000;

/**
 * V120 (FR-120-01): shown content is being read again. The line takes no room
 * (it is out of the flow, so also out of a flex or grid gap), so nothing moves.
 */
export function RefreshLine({ active }: Readonly<{ active: boolean }>) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSlow(true), REFRESH_LINE_AFTER);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [active]);

  if (!active || !slow) {
    return null;
  }
  return (
    <LinearProgress
      aria-label={tr('Updating')}
      sx={{
        position: 'absolute', left: 0, right: 0, height: 2,
        '@media (prefers-reduced-motion: reduce)': { '& .MuiLinearProgress-bar': { animation: 'none', width: '100%' } },
      }}
    />
  );
}
