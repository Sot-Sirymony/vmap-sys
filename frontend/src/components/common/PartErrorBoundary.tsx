import { useEffect, type ReactNode } from 'react';
import { tr } from '../../i18n/translate';
import { askRelease } from '../../utils/release';
import { ErrorMessage } from './ErrorMessage';
import { ErrorCatcher } from './ErrorCatcher';
import { FileLoadError } from './lazyPart';

function PartProblem({ error, onRetry }: Readonly<{ error: unknown; onRetry: () => void }>) {
  useEffect(() => {
    // FR-100-08: a missing file is the first sign of a new release.
    if (error instanceof FileLoadError) void askRelease();
  }, [error]);
  return <ErrorMessage message={tr('This part could not be shown.')} onRetry={onRetry} />;
}

/** V100 (FR-100-06): when a chart, window or panel fails, only its own place shows the message. */
export function PartErrorBoundary({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ErrorCatcher place="part-draw" fallback={({ error }, retry) => <PartProblem error={error} onRetry={retry} />}>
      {children}
    </ErrorCatcher>
  );
}
