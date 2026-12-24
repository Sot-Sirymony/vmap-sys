import MuiAlert from '@mui/material/Alert';
import MuiButton from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import { tr } from '../../i18n/translate';
import type { AreaNumbersState } from '../../hooks/useAreaNumbers';
import { ProgressBar } from '../common/ProgressBar';
import { RelativeDate } from '../common/RelativeDate';

export function dreamsText(count: number) {
  return tr(count === 1 ? '1 dream' : '{count} dreams', { count });
}

export function goalsText(count: number) {
  return tr(count === 1 ? '1 goal' : '{count} goals', { count });
}

/** The short grey placeholder of a number that is on its way (FR-95-15). */
export function NumberPlaceholder() {
  return (
    <span className="area-number-placeholder">
      <Skeleton variant="text" component="span" width={40} />
      <span className="sr-only">{tr('Loading')}</span>
    </span>
  );
}

/** The bar with its percent; "—" without goals or while it is not known (FR-95-07). */
export function AreaProgress({ numbers }: { numbers: AreaNumbersState }) {
  if (numbers === 'loading') return <NumberPlaceholder />;
  if (numbers === null || numbers.progress === null) return <>—</>;
  return (
    <span className="area-progress">
      <ProgressBar value={numbers.progress} label={tr('{percent}% done', { percent: numbers.progress })} />
      <span>{numbers.progress}%</span>
    </span>
  );
}

/** The earliest date of the open dreams; late dates are red and say so (FR-95-08). */
export function AreaNextTarget({ numbers }: { numbers: AreaNumbersState }) {
  if (numbers === 'loading') return <NumberPlaceholder />;
  if (!numbers?.nextTarget) return <>—</>;
  return <RelativeDate date={numbers.nextTarget} />;
}

/** One line above the table when the numbers could not load; the areas stay usable (FR-95-15). */
export function AreaNumbersError({ onRetry }: { onRetry: () => void }) {
  return (
    <MuiAlert severity="warning" action={<MuiButton color="inherit" size="small" onClick={onRetry}>{tr('Retry')}</MuiButton>}>
      {tr('Dream and goal numbers could not be loaded.')}
    </MuiAlert>
  );
}
