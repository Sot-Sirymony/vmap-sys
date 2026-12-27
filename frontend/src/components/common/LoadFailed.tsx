import Alert from '@mui/material/Alert';
import { tr } from '../../i18n/translate';
import { Button } from './Button';

/** V106 (FR-106-30, FR-106-31): a part that could not be loaded says so in its own place, with Try again. */
export function LoadFailed({ text, onRetry }: Readonly<{ text: string; onRetry: () => void }>) {
  return (
    <Alert severity="error" action={<Button variant="text" onClick={onRetry}>{tr('Try again')}</Button>}>{text}</Alert>
  );
}
