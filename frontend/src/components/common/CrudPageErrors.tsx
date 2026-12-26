import { tr } from '../../i18n/translate';
import { ErrorMessage } from './ErrorMessage';
import { RefreshLine } from './RefreshLine';

type CrudPageErrorsProps = {
  crud: { loadError: string; actionError: string; refreshing: boolean; reload: () => Promise<void> };
};

/**
 * V94 (FR-94-06, BR-94-4): the errors that belong to the page: the list did not
 * load, with Retry, and an action made on the page itself was refused, without
 * one, because loading again would not repeat it.
 */
export function CrudPageErrors({ crud }: Readonly<CrudPageErrorsProps>) {
  return (
    <>
      <RefreshLine active={crud.refreshing} />
      {crud.loadError && <ErrorMessage message={crud.loadError} onRetry={() => void crud.reload()} />}
      {crud.actionError && <ErrorMessage message={tr(crud.actionError)} />}
    </>
  );
}
