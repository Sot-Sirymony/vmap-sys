import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { StreamlineSize } from '../../types/streamline';
import { sizeWords } from './groundLabels';

/** V82 (FR-82-10, FR-82-12): the size of a goal or step, in words. Nothing when the server sent none. */
export function StreamlineSizeWords({ sizes, reasons }: { sizes?: StreamlineSize[]; reasons?: string[] }) {
  const words = sizeWords(sizes);
  if (!words) return null;
  return (
    <Typography variant="body2" data-testid="streamline-size">
      <strong>{tr('Size: {size}', { size: words })}</strong>
      {reasons && reasons.length > 0 && <span> · {reasons.map((reason) => tr(reason)).join(' · ')}</span>}
    </Typography>
  );
}
