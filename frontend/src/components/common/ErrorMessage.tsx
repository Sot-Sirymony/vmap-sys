import type { ReactNode } from 'react';
import MuiAlert from '@mui/material/Alert';
import MuiButton from '@mui/material/Button';
import { tr } from '../../i18n/translate';

type ErrorMessageProps = {
  message: ReactNode;
  /**
   * FR-20.3: a failed load should offer the fix, not just the fact. When
   * provided, the alert carries a Retry action wired to the page's reload.
   */
  onRetry?: () => void;
  /** V104 (FR-104-40): the coach and admin pages say "Try again". */
  tryAgain?: boolean;
};

export function ErrorMessage({ message, onRetry, tryAgain }: ErrorMessageProps) {
  return (
    <MuiAlert
      severity="error"
      action={
        onRetry && (
          <MuiButton color="inherit" size="small" onClick={onRetry}>
            {tryAgain ? tr('Try again') : tr('Retry')}
          </MuiButton>
        )
      }
    >
      {message}
    </MuiAlert>
  );
}
