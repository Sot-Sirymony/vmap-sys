import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ApiError } from '../../api/apiClient';
import { tr } from '../../i18n/translate';
import { Button } from './Button';

/** The list each kind of record stands in. */
const LISTS = {
  area: ['Vision Areas', '/vision-areas'],
  dream: ['Dreams', '/dreams'],
  goal: ['Goals', '/goals'],
  step: ['Steps', '/steps'],
  task: ['Tasks', '/tasks'],
  partner: ['People', '/partners'],
  review: ['Streamline', '/streamline'],
  report: ['Reports', '/vision-map/reports'],
} as const;

/** The server answers 404 for a record that does not exist and for one of somebody else. */
export function isMissing(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

/** V102 (FR-102-23): the record is not there, or it belongs to someone else; it never says which. One button leads to its list. */
export function MissingRecord({ kind, children }: Readonly<{ kind: keyof typeof LISTS; children?: ReactNode }>) {
  const navigate = useNavigate();
  const [page, to] = LISTS[kind];
  return (
    <div className="page-problem">
      <p role="alert">{tr('This record was not found. It may belong to someone else or have been deleted.')}</p>
      <div className="row-actions">
        <Button onClick={() => navigate(to)}>{tr('Go to {page}', { page: tr(page) })}</Button>
        {children}
      </div>
    </div>
  );
}
