import type { ReactNode } from 'react';
import { tr } from '../../i18n/translate';
import { reloadNow } from '../../utils/release';
import { ErrorCatcher } from './ErrorCatcher';

/**
 * V100 (FR-100-05): the last resort, around everything. Plain elements only:
 * the theme, the router or the session may be what failed.
 */
export function AppErrorBoundary({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <ErrorCatcher
      place="app-draw"
      fallback={({ reference }) => (
        <main className="app-problem" role="alert">
          <h1>{tr('Vision Map could not be shown')}</h1>
          <p>{tr('Your saved work is safe.')}</p>
          <p>{tr('Reference: {reference}', { reference })}</p>
          <button type="button" onClick={reloadNow}>{tr('Reload')}</button>
        </main>
      )}
    >
      {children}
    </ErrorCatcher>
  );
}
